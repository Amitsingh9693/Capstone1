const PaymentRecord = require('../models/PaymentRecord');
const PaymentLedgerEntry = require('../models/PaymentLedgerEntry');
const FarmerProfile = require('../models/FarmerProfile');
const { logAuditAction } = require('../middleware/audit');

const createHttpError = (message, statusCode = 400, code = 'INVALID_REQUEST') => {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
};

/**
 * Computes current ledger balance for a given payment record
 */
const getPaymentLedgerBalance = async (paymentRecordId) => {
  const entries = await PaymentLedgerEntry.find({ paymentRecordId }).sort({ createdAt: 1, _id: 1 });
  return entries.reduce((sum, entry) => sum + entry.signedAmount, 0);
};

/**
 * Records initial immutable ledger entries when a procurement J-Form is finalized
 */
const recordInitialProcurementLedger = async ({
  paymentRecord,
  procurementRecord,
  actor,
  note
}) => {
  const grossValue =
    procurementRecord.payoutBreakdown?.grossValueBeforeDeductions ?? procurementRecord.totalAmount;
  const deductionValue = Math.max(0, grossValue - procurementRecord.totalAmount);

  const entries = [];
  let runningBalance = 0;

  if (grossValue > 0) {
    runningBalance += grossValue;
    entries.push({
      paymentRecordId: paymentRecord._id,
      procurementRecordId: procurementRecord._id,
      bookingId: paymentRecord.bookingId,
      farmerId: paymentRecord.farmerId,
      centreId: procurementRecord.centreId,
      entryType: 'GROSS_PROCUREMENT_CREDIT',
      direction: 'CREDIT',
      amount: grossValue,
      signedAmount: grossValue,
      balanceAfter: runningBalance,
      reference: procurementRecord.receiptNumber,
      actorId: actor?._id,
      actorRole: actor?.role || 'OFFICER',
      note: `Gross MSP credit for ${procurementRecord.netWeightKg} kg net weight`,
      metadata: {
        mspPerQuintal: procurementRecord.mspPerQuintal,
        netWeightKg: procurementRecord.netWeightKg
      }
    });
  }

  if (deductionValue > 0) {
    runningBalance = Math.max(0, runningBalance - deductionValue);
    entries.push({
      paymentRecordId: paymentRecord._id,
      procurementRecordId: procurementRecord._id,
      bookingId: paymentRecord.bookingId,
      farmerId: paymentRecord.farmerId,
      centreId: procurementRecord.centreId,
      entryType: 'QUALITY_DEDUCTION',
      direction: 'DEBIT',
      amount: deductionValue,
      signedAmount: -deductionValue,
      balanceAfter: runningBalance,
      reference: procurementRecord.receiptNumber,
      actorId: actor?._id,
      actorRole: actor?.role || 'OFFICER',
      note:
        procurementRecord.rejectionReason ||
        procurementRecord.deductionReason ||
        'Quality/moisture/grade deduction applied',
      metadata: procurementRecord.payoutBreakdown
    });
  }

  entries.push({
    paymentRecordId: paymentRecord._id,
    procurementRecordId: procurementRecord._id,
    bookingId: paymentRecord.bookingId,
    farmerId: paymentRecord.farmerId,
    centreId: procurementRecord.centreId,
    entryType: 'PAYOUT_INITIATED',
    direction: 'INFO',
    amount: paymentRecord.amount,
    signedAmount: 0,
    balanceAfter: runningBalance,
    reference: paymentRecord.reference,
    actorId: actor?._id,
    actorRole: actor?.role || 'OFFICER',
    note:
      note ||
      (paymentRecord.status === 'PENDING'
        ? `DBT payout queued (${paymentRecord.bankName} / ${paymentRecord.bankAccountRef})`
        : `Payout held (${paymentRecord.failureReason || 'Quality rejected or KYC pending'})`)
  });

  return PaymentLedgerEntry.insertMany(entries);
};

/**
 * Records an amendment delta entry in the payment ledger
 */
const recordAmendmentLedger = async ({
  paymentRecord,
  procurementRecord,
  previousAmount,
  newAmount,
  reason,
  actor
}) => {
  const delta = newAmount - previousAmount;
  const currentBalance = await getPaymentLedgerBalance(paymentRecord._id);
  const nextBalance = Math.max(0, currentBalance + delta);

  return PaymentLedgerEntry.create({
    paymentRecordId: paymentRecord._id,
    procurementRecordId: procurementRecord._id,
    bookingId: paymentRecord.bookingId,
    farmerId: paymentRecord.farmerId,
    centreId: procurementRecord.centreId,
    entryType: 'AMENDMENT_ADJUSTMENT',
    direction: delta >= 0 ? 'CREDIT' : 'DEBIT',
    amount: Math.abs(delta),
    signedAmount: delta,
    balanceAfter: nextBalance,
    reference: `${procurementRecord.receiptNumber}-AMD-${procurementRecord.amendments?.length || 1}`,
    actorId: actor?._id,
    actorRole: actor?.role || 'OFFICER',
    note: `J-Form amended: ${reason}`,
    metadata: {
      previousAmount,
      newAmount,
      delta
    }
  });
};

/**
 * Verifies Officer belongs to the procurement centre associated with the payment
 */
const assertOfficerCentreAccess = (payment, procurementRecord, actor) => {
  if (
    actor?.role === 'OFFICER' &&
    actor.assignedCentreId &&
    procurementRecord?.centreId &&
    procurementRecord.centreId.toString() !== actor.assignedCentreId.toString()
  ) {
    throw createHttpError(
      'Access denied. You can only manage payments for your assigned procurement centre.',
      403,
      'FORBIDDEN'
    );
  }
};

/**
 * Atomically settles a PENDING payment and appends an immutable PAYOUT_DISBURSED debit
 */
const settlePayment = async ({ paymentId, actor, idempotencyKey, providerEventId, req }) => {
  const existingPayment = await PaymentRecord.findById(paymentId)
    .populate('farmerId', 'name phone')
    .populate('procurementRecordId');

  if (!existingPayment) {
    throw createHttpError('Payment record not found.', 404, 'PAYMENT_NOT_FOUND');
  }

  assertOfficerCentreAccess(existingPayment, existingPayment.procurementRecordId, actor);

  // Idempotent providerEventId / idempotencyKey check
  if (idempotencyKey) {
    const dupLedger = await PaymentLedgerEntry.findOne({ idempotencyKey });
    if (dupLedger) {
      return { payment: existingPayment, alreadyProcessed: true };
    }
  }

  if (
    providerEventId &&
    existingPayment.status === 'PROCESSED' &&
    existingPayment.providerEventId === providerEventId
  ) {
    return { payment: existingPayment, alreadyProcessed: true };
  }

  if (existingPayment.amount <= 0) {
    throw createHttpError(
      'Cannot disburse payment with zero or negative amount.',
      400,
      'INVALID_PAYMENT_AMOUNT'
    );
  }

  if (existingPayment.status !== 'PENDING') {
    throw createHttpError(
      `Cannot process payment from status ${existingPayment.status}. Only PENDING payments can be disbursed.`,
      409,
      'INVALID_STATUS_TRANSITION'
    );
  }

  const updateFields = {
    status: 'PROCESSED',
    confirmedAt: new Date(),
    failureReason: undefined
  };
  if (providerEventId) {
    updateFields.providerEventId = providerEventId;
  }

  const updatedPayment = await PaymentRecord.findOneAndUpdate(
    { _id: paymentId, status: 'PENDING' },
    { $set: updateFields },
    { new: true }
  )
    .populate('farmerId', 'name phone')
    .populate('procurementRecordId');

  if (!updatedPayment) {
    throw createHttpError(
      'Payment state changed concurrently. Please refresh and check status.',
      409,
      'CONCURRENT_PAYMENT_CONFLICT'
    );
  }

  const currentBalance = await getPaymentLedgerBalance(updatedPayment._id);
  const balanceAfter = Math.max(0, currentBalance - updatedPayment.amount);

  await PaymentLedgerEntry.create({
    paymentRecordId: updatedPayment._id,
    procurementRecordId: updatedPayment.procurementRecordId._id,
    bookingId: updatedPayment.bookingId,
    farmerId: updatedPayment.farmerId._id,
    centreId: updatedPayment.procurementRecordId.centreId,
    entryType: 'PAYOUT_DISBURSED',
    direction: 'DEBIT',
    amount: updatedPayment.amount,
    signedAmount: -updatedPayment.amount,
    balanceAfter,
    reference: updatedPayment.reference,
    idempotencyKey: idempotencyKey || undefined,
    actorId: actor?._id,
    actorRole: actor?.role || 'OFFICER',
    note: `DBT payout settled to ${updatedPayment.bankName} (${updatedPayment.bankAccountRef})`,
    metadata: {
      ifsc: updatedPayment.ifsc,
      providerEventId
    }
  });

  await logAuditAction({
    req,
    actor,
    action: 'PAYMENT_PROCESSED',
    resourceType: 'PaymentRecord',
    resourceId: updatedPayment._id,
    details: {
      amount: updatedPayment.amount,
      reference: updatedPayment.reference,
      providerEventId
    }
  });

  return { payment: updatedPayment, alreadyProcessed: false };
};

/**
 * Marks a PENDING payment as FAILED and logs the failure in the ledger
 */
const failPayment = async ({ paymentId, reason, actor, providerEventId, req }) => {
  const existingPayment = await PaymentRecord.findById(paymentId)
    .populate('farmerId', 'name phone')
    .populate('procurementRecordId');

  if (!existingPayment) {
    throw createHttpError('Payment record not found.', 404, 'PAYMENT_NOT_FOUND');
  }

  assertOfficerCentreAccess(existingPayment, existingPayment.procurementRecordId, actor);

  if (existingPayment.status !== 'PENDING') {
    throw createHttpError(
      `Cannot mark payment FAILED from status ${existingPayment.status}.`,
      409,
      'INVALID_STATUS_TRANSITION'
    );
  }

  const failureReason = reason || 'NPCI / PFMS bank credit rejected';
  const updatedPayment = await PaymentRecord.findOneAndUpdate(
    { _id: paymentId, status: 'PENDING' },
    {
      $set: {
        status: 'FAILED',
        failureReason,
        ...(providerEventId ? { providerEventId } : {})
      }
    },
    { new: true }
  )
    .populate('farmerId', 'name phone')
    .populate('procurementRecordId');

  if (!updatedPayment) {
    throw createHttpError('Payment state changed concurrently.', 409, 'CONCURRENT_PAYMENT_CONFLICT');
  }

  const currentBalance = await getPaymentLedgerBalance(updatedPayment._id);

  await PaymentLedgerEntry.create({
    paymentRecordId: updatedPayment._id,
    procurementRecordId: updatedPayment.procurementRecordId._id,
    bookingId: updatedPayment.bookingId,
    farmerId: updatedPayment.farmerId._id,
    centreId: updatedPayment.procurementRecordId.centreId,
    entryType: 'PAYOUT_FAILED',
    direction: 'INFO',
    amount: updatedPayment.amount,
    signedAmount: 0,
    balanceAfter: currentBalance,
    reference: updatedPayment.reference,
    actorId: actor?._id,
    actorRole: actor?.role || 'OFFICER',
    note: `DBT payout failed: ${failureReason}`,
    metadata: { providerEventId }
  });

  await logAuditAction({
    req,
    actor,
    action: 'PAYMENT_FAILED',
    resourceType: 'PaymentRecord',
    resourceId: updatedPayment._id,
    details: { reason: failureReason, reference: updatedPayment.reference }
  });

  return updatedPayment;
};

/**
 * Retries a FAILED or UNKNOWN (or KYC-held NOT_INITIATED with >0 amount) payment by moving it back to PENDING
 */
const retryPayment = async ({ paymentId, actor, req }) => {
  const existingPayment = await PaymentRecord.findById(paymentId)
    .populate('farmerId', 'name phone')
    .populate('procurementRecordId');

  if (!existingPayment) {
    throw createHttpError('Payment record not found.', 404, 'PAYMENT_NOT_FOUND');
  }

  assertOfficerCentreAccess(existingPayment, existingPayment.procurementRecordId, actor);

  if (!['FAILED', 'UNKNOWN', 'NOT_INITIATED'].includes(existingPayment.status)) {
    throw createHttpError(
      `Cannot retry payment from status ${existingPayment.status}.`,
      409,
      'INVALID_STATUS_TRANSITION'
    );
  }

  if (existingPayment.amount <= 0) {
    throw createHttpError(
      'Cannot retry payment for rejected/zero-amount procurement.',
      400,
      'INVALID_PAYMENT_AMOUNT'
    );
  }

  const profile = await FarmerProfile.findOne({ userId: existingPayment.farmerId._id });
  if (!profile || profile.verificationStatus !== 'VERIFIED' || !profile.bankAccountRef || !profile.ifsc) {
    throw createHttpError(
      'Farmer KYC and verified bank details are required before retrying payout.',
      400,
      'BANK_KYC_UNVERIFIED'
    );
  }

  const newRef = `PFMS-DBT-2026-${Math.floor(100000 + Math.random() * 900000)}`;
  const updatedPayment = await PaymentRecord.findOneAndUpdate(
    { _id: paymentId, status: existingPayment.status },
    {
      $set: {
        status: 'PENDING',
        reference: newRef,
        bankAccountRef: profile.bankAccountRef,
        bankName: profile.bankName,
        ifsc: profile.ifsc,
        failureReason: undefined
      }
    },
    { new: true }
  )
    .populate('farmerId', 'name phone')
    .populate('procurementRecordId');

  if (!updatedPayment) {
    throw createHttpError('Payment state changed concurrently.', 409, 'CONCURRENT_PAYMENT_CONFLICT');
  }

  const currentBalance = await getPaymentLedgerBalance(updatedPayment._id);

  await PaymentLedgerEntry.create({
    paymentRecordId: updatedPayment._id,
    procurementRecordId: updatedPayment.procurementRecordId._id,
    bookingId: updatedPayment.bookingId,
    farmerId: updatedPayment.farmerId._id,
    centreId: updatedPayment.procurementRecordId.centreId,
    entryType: 'PAYOUT_RETRY',
    direction: 'INFO',
    amount: updatedPayment.amount,
    signedAmount: 0,
    balanceAfter: currentBalance,
    reference: newRef,
    actorId: actor?._id,
    actorRole: actor?.role || 'OFFICER',
    note: `Payment re-queued for DBT retry (${profile.bankName} / ${profile.bankAccountRef})`
  });

  await logAuditAction({
    req,
    actor,
    action: 'PAYMENT_RETRY_QUEUED',
    resourceType: 'PaymentRecord',
    resourceId: updatedPayment._id,
    details: { previousRef: existingPayment.reference, newRef }
  });

  return updatedPayment;
};

/**
 * Fetches immutable ledger entries for a payment record with role-based scoping
 */
const getPaymentLedger = async ({ paymentId, user }) => {
  const payment = await PaymentRecord.findById(paymentId)
    .populate('farmerId', 'name phone')
    .populate('procurementRecordId');

  if (!payment) {
    throw createHttpError('Payment record not found.', 404, 'PAYMENT_NOT_FOUND');
  }

  if (user.role === 'FARMER' && payment.farmerId._id.toString() !== user._id.toString()) {
    throw createHttpError('Access denied to this payment ledger.', 403, 'FORBIDDEN');
  }

  assertOfficerCentreAccess(payment, payment.procurementRecordId, user);

  const entries = await PaymentLedgerEntry.find({ paymentRecordId: payment._id })
    .populate('actorId', 'name role')
    .sort({ createdAt: 1, _id: 1 });

  const outstandingBalance = entries.reduce((sum, e) => sum + e.signedAmount, 0);

  return {
    payment,
    outstandingBalance,
    entries
  };
};

/**
 * Reconciles ProcurementRecord, PaymentRecord, and PaymentLedgerEntry totals
 */
const getLedgerReconciliation = async ({ centreId } = {}) => {
  const ledgerMatch = centreId ? { centreId } : {};
  const ledgerEntries = await PaymentLedgerEntry.find(ledgerMatch);

  const summary = ledgerEntries.reduce(
    (acc, entry) => {
      if (entry.entryType === 'GROSS_PROCUREMENT_CREDIT') acc.totalGrossCredits += entry.amount;
      if (entry.entryType === 'QUALITY_DEDUCTION') acc.totalQualityDeductions += entry.amount;
      if (entry.entryType === 'AMENDMENT_ADJUSTMENT') acc.netAmendmentAdjustments += entry.signedAmount;
      if (entry.entryType === 'PAYOUT_DISBURSED') acc.totalDisbursed += entry.amount;
      acc.outstandingPayableBalance += entry.signedAmount;
      acc.totalEntries += 1;
      return acc;
    },
    {
      totalEntries: 0,
      totalGrossCredits: 0,
      totalQualityDeductions: 0,
      netAmendmentAdjustments: 0,
      totalDisbursed: 0,
      outstandingPayableBalance: 0
    }
  );

  const payments = await PaymentRecord.find().populate('procurementRecordId', 'centreId');
  const scopedPayments = centreId
    ? payments.filter((p) => p.procurementRecordId?.centreId?.toString() === centreId.toString())
    : payments;

  const paymentStatusBreakdown = scopedPayments.reduce((acc, p) => {
    if (!acc[p.status]) {
      acc[p.status] = { count: 0, amount: 0 };
    }
    acc[p.status].count += 1;
    acc[p.status].amount += p.amount;
    return acc;
  }, {});

  const pendingAndHeldAmount =
    (paymentStatusBreakdown.PENDING?.amount || 0) +
    (paymentStatusBreakdown.FAILED?.amount || 0) +
    (paymentStatusBreakdown.UNKNOWN?.amount || 0) +
    (paymentStatusBreakdown.NOT_INITIATED?.amount || 0);

  return {
    ...summary,
    paymentStatusBreakdown,
    expectedOutstandingFromPayments: pendingAndHeldAmount,
    isBalanced: summary.outstandingPayableBalance === pendingAndHeldAmount
  };
};

module.exports = {
  getPaymentLedgerBalance,
  recordInitialProcurementLedger,
  recordAmendmentLedger,
  settlePayment,
  failPayment,
  retryPayment,
  getPaymentLedger,
  getLedgerReconciliation
};
