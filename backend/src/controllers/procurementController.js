const Booking = require('../models/Booking');
const ProcurementRecord = require('../models/ProcurementRecord');
const PaymentRecord = require('../models/PaymentRecord');
const FarmerProfile = require('../models/FarmerProfile');
const { sendNotification } = require('../services/notificationService');
const { broadcastQueueUpdate } = require('../services/queueService');
const { logAuditAction } = require('../middleware/audit');
const { calculateProcurementPayout } = require('../services/payoutRuleService');
const {
  recordInitialProcurementLedger,
  recordAmendmentLedger,
  settlePayment,
  failPayment,
  retryPayment,
  getPaymentLedger,
  getLedgerReconciliation
} = require('../services/paymentLedgerService');

const finalizeProcurement = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('farmerId')
      .populate('centreId')
      .populate({
        path: 'cropRegistrationId',
        populate: { path: 'cropId' }
      });

    if (!booking) {
      return res.status(404).json({
        error: { code: 'BOOKING_NOT_FOUND', message: 'Booking not found.' }
      });
    }

    if (
      req.user.role === 'OFFICER' &&
      req.user.assignedCentreId &&
      booking.centreId?._id?.toString() !== req.user.assignedCentreId.toString()
    ) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'Access denied. Booking belongs to another procurement centre.'
        }
      });
    }

    if (!['CHECKED_IN', 'IN_SERVICE'].includes(booking.status)) {
      return res.status(400).json({
        error: {
          code: 'INVALID_STATUS',
          message: `Cannot finalize procurement from booking status ${booking.status}.`
        }
      });
    }

    const existingRecord = await ProcurementRecord.findOne({ bookingId: booking._id });
    if (existingRecord) {
      return res.status(409).json({
        error: {
          code: 'ALREADY_FINALIZED',
          message: 'Procurement has already been finalized for this booking.'
        }
      });
    }

    const {
      grossWeightKg,
      tareWeightKg,
      moistureContentPercent,
      foreignMatterPercent,
      qualityGrade,
      deductionKg = 0,
      deductionReason,
      rejectionReason
    } = req.body;

    const crop = booking.cropRegistrationId?.cropId;

    // Evaluate weighment, quality thresholds, and payout rules
    const payout = calculateProcurementPayout({
      grossWeightKg,
      tareWeightKg,
      moistureContentPercent,
      foreignMatterPercent,
      qualityGrade,
      manualDeductionKg: deductionKg,
      deductionReason,
      rejectionReason,
      crop
    });

    const randomReceipt = Math.floor(1000 + Math.random() * 9000);
    const receiptNumber = `J-FORM-2026-${Date.now().toString().slice(-4)}${randomReceipt}`;

    const procurementRecord = await ProcurementRecord.create({
      bookingId: booking._id,
      receiptNumber,
      centreId: booking.centreId._id,
      officerId: req.user._id,
      farmerId: booking.farmerId._id,
      cropId: crop?._id,
      ...payout,
      finalizedAt: new Date()
    });

    booking.status = 'COMPLETED';
    booking.completedAt = new Date();
    await booking.save();

    // Load verified farmer bank & KYC details from FarmerProfile
    const farmerProfile = await FarmerProfile.findOne({ userId: booking.farmerId._id });
    const hasVerifiedBank = Boolean(
      farmerProfile &&
        farmerProfile.verificationStatus === 'VERIFIED' &&
        farmerProfile.bankAccountRef &&
        farmerProfile.ifsc
    );

    let initialPaymentStatus = 'PENDING';
    let holdReason;

    if (payout.qualityStatus === 'REJECTED' || payout.totalAmount <= 0) {
      initialPaymentStatus = 'NOT_INITIATED';
      holdReason = payout.rejectionReason || 'Zero payable amount after quality inspection';
    } else if (!hasVerifiedBank) {
      initialPaymentStatus = 'NOT_INITIATED';
      holdReason = 'Farmer KYC or bank details pending verification';
    }

    const dbtRef = `PFMS-DBT-2026-${Math.floor(100000 + Math.random() * 900000)}`;
    const paymentRecord = await PaymentRecord.create({
      bookingId: booking._id,
      procurementRecordId: procurementRecord._id,
      farmerId: booking.farmerId._id,
      amount: payout.totalAmount,
      currency: 'INR',
      status: initialPaymentStatus,
      reference: dbtRef,
      bankAccountRef: farmerProfile?.bankAccountRef || 'Unverified Bank Account',
      bankName: farmerProfile?.bankName || 'Not Configured',
      ifsc: farmerProfile?.ifsc || 'N/A',
      failureReason: holdReason
    });

    // Append immutable credit, deduction, and initiation entries to the Payment Ledger
    await recordInitialProcurementLedger({
      paymentRecord,
      procurementRecord,
      actor: req.user
    });

    await logAuditAction({
      req,
      action: 'PROCUREMENT_FINALIZED',
      resourceType: 'ProcurementRecord',
      resourceId: procurementRecord._id,
      details: {
        receiptNumber,
        netWeightKg: payout.netWeightKg,
        acceptedQuintals: payout.acceptedQuantityQuintals,
        totalAmount: payout.totalAmount,
        qualityStatus: payout.qualityStatus,
        payoutBreakdown: payout.payoutBreakdown
      }
    });

    await sendNotification({
      userId: booking.farmerId._id,
      type: 'PROCUREMENT_FINALIZED',
      title: 'Procurement Certificate Issued (J-Form)',
      message: `Weight: ${payout.acceptedQuantityQuintals} qtl accepted at ₹${payout.payoutBreakdown.effectiveRatePerQuintal}/qtl. Total Amount: ₹${payout.totalAmount.toLocaleString('en-IN')}. Receipt: ${receiptNumber}.`,
      titleHi: 'जे-फॉर्म रसीद जारी हुई',
      messageHi: `वजन: ${payout.acceptedQuantityQuintals} क्विंटल स्वीकृत (दर ₹${payout.payoutBreakdown.effectiveRatePerQuintal}/क्विंटल)। कुल राशि: ₹${payout.totalAmount.toLocaleString('en-IN')}। रसीद: ${receiptNumber}।`,
      titlePa: 'ਜੇ-ਫਾਰਮ ਰਸੀਦ ਜਾਰੀ ਹੋਈ',
      messagePa: `ਵਜ਼ਨ: ${payout.acceptedQuantityQuintals} ਕੁਇੰਟਲ ਪ੍ਰਵਾਨਿਤ (ਦਰ ₹${payout.payoutBreakdown.effectiveRatePerQuintal}/ਕੁਇੰਟਲ)। ਕੁੱਲ ਰਕਮ: ₹${payout.totalAmount.toLocaleString('en-IN')}। ਰਸੀਦ: ${receiptNumber}।`,
      link: `/procurement-records/${procurementRecord._id}`
    });

    await broadcastQueueUpdate(booking.centreId._id);

    res.status(201).json({
      message: 'Procurement record finalized and payment ledger updated.',
      data: {
        procurementRecord,
        paymentRecord
      }
    });
  } catch (error) {
    next(error);
  }
};

const amendProcurementRecord = async (req, res, next) => {
  try {
    const record = await ProcurementRecord.findById(req.params.id).populate('cropId');
    if (!record) {
      return res.status(404).json({
        error: { code: 'RECORD_NOT_FOUND', message: 'Procurement record not found.' }
      });
    }

    if (
      req.user.role === 'OFFICER' &&
      req.user.assignedCentreId &&
      record.centreId.toString() !== req.user.assignedCentreId.toString()
    ) {
      return res.status(403).json({
        error: { code: 'FORBIDDEN', message: 'Access denied to amend another centre record.' }
      });
    }

    const payment = await PaymentRecord.findOne({ procurementRecordId: record._id });
    if (payment && payment.status === 'PROCESSED') {
      return res.status(409).json({
        error: {
          code: 'PAYMENT_ALREADY_SETTLED',
          message: 'Cannot amend procurement record after DBT payment has been PROCESSED.'
        }
      });
    }

    const {
      reason,
      grossWeightKg = record.grossWeightKg,
      tareWeightKg = record.tareWeightKg,
      moistureContentPercent = record.moistureContentPercent,
      foreignMatterPercent = record.foreignMatterPercent,
      qualityGrade = record.qualityGrade,
      deductionKg = 0,
      deductionReason,
      rejectionReason
    } = req.body;

    if (!reason || !String(reason).trim()) {
      return res.status(400).json({
        error: { code: 'REASON_REQUIRED', message: 'An amendment reason is required.' }
      });
    }

    const previousValues = {
      grossWeightKg: record.grossWeightKg,
      tareWeightKg: record.tareWeightKg,
      netWeightKg: record.netWeightKg,
      moistureContentPercent: record.moistureContentPercent,
      foreignMatterPercent: record.foreignMatterPercent,
      qualityGrade: record.qualityGrade,
      qualityStatus: record.qualityStatus,
      acceptedQuantityKg: record.acceptedQuantityKg,
      acceptedQuantityQuintals: record.acceptedQuantityQuintals,
      deductionKg: record.deductionKg,
      totalAmount: record.totalAmount
    };

    const updatedPayout = calculateProcurementPayout({
      grossWeightKg,
      tareWeightKg,
      moistureContentPercent,
      foreignMatterPercent,
      qualityGrade,
      manualDeductionKg: deductionKg,
      deductionReason,
      rejectionReason,
      crop: record.cropId
    });

    const previousAmount = record.totalAmount;

    record.amendments.push({
      amendedBy: req.user._id,
      amendedAt: new Date(),
      reason: String(reason).trim(),
      previousValues
    });

    Object.assign(record, updatedPayout);
    await record.save();

    if (payment) {
      const profile = await FarmerProfile.findOne({ userId: record.farmerId });
      const hasVerifiedBank = Boolean(
        profile && profile.verificationStatus === 'VERIFIED' && profile.bankAccountRef && profile.ifsc
      );

      payment.amount = updatedPayout.totalAmount;
      if (updatedPayout.qualityStatus === 'REJECTED' || updatedPayout.totalAmount <= 0) {
        payment.status = 'NOT_INITIATED';
        payment.failureReason = updatedPayout.rejectionReason || 'Zero payable amount after amendment';
      } else if (payment.status === 'NOT_INITIATED' && hasVerifiedBank) {
        payment.status = 'PENDING';
        payment.failureReason = undefined;
      }
      await payment.save();

      await recordAmendmentLedger({
        paymentRecord: payment,
        procurementRecord: record,
        previousAmount,
        newAmount: updatedPayout.totalAmount,
        reason: String(reason).trim(),
        actor: req.user
      });
    }

    await logAuditAction({
      req,
      action: 'PROCUREMENT_AMENDED',
      resourceType: 'ProcurementRecord',
      resourceId: record._id,
      details: {
        reason: String(reason).trim(),
        previousAmount,
        newAmount: updatedPayout.totalAmount
      }
    });

    res.status(200).json({
      message: 'Procurement record amended and ledger adjusted.',
      data: {
        procurementRecord: record,
        paymentRecord: payment
      }
    });
  } catch (error) {
    next(error);
  }
};

const getProcurementRecord = async (req, res, next) => {
  try {
    let record = await ProcurementRecord.findById(req.params.id)
      .populate('farmerId', 'name phone')
      .populate('centreId')
      .populate('cropId')
      .populate('officerId', 'name phone')
      .populate('bookingId');

    // Support lookup by bookingId as used by ProcurementHistoryPage
    if (!record) {
      record = await ProcurementRecord.findOne({ bookingId: req.params.id })
        .populate('farmerId', 'name phone')
        .populate('centreId')
        .populate('cropId')
        .populate('officerId', 'name phone')
        .populate('bookingId');
    }

    if (!record) {
      return res.status(404).json({
        error: { code: 'RECORD_NOT_FOUND', message: 'Procurement record not found.' }
      });
    }

    if (req.user.role === 'FARMER' && record.farmerId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        error: { code: 'FORBIDDEN', message: 'Access denied to this procurement record.' }
      });
    }

    const payment = await PaymentRecord.findOne({ procurementRecordId: record._id });

    res.status(200).json({
      data: {
        ...record.toObject(),
        payment
      }
    });
  } catch (error) {
    next(error);
  }
};

const getPayments = async (req, res, next) => {
  try {
    const query = {};
    if (req.user.role === 'FARMER') {
      query.farmerId = req.user._id;
    }

    let payments = await PaymentRecord.find(query)
      .populate('farmerId', 'name phone')
      .populate({
        path: 'procurementRecordId',
        populate: [{ path: 'cropId' }, { path: 'centreId' }]
      })
      .sort({ createdAt: -1 });

    if (req.user.role === 'OFFICER' && req.user.assignedCentreId) {
      payments = payments.filter(
        (p) => p.procurementRecordId?.centreId?._id?.toString() === req.user.assignedCentreId.toString()
      );
    }

    res.status(200).json({ data: payments });
  } catch (error) {
    next(error);
  }
};

const processPayment = async (req, res, next) => {
  try {
    const idempotencyKey = req.headers['idempotency-key'] || req.body?.idempotencyKey;
    const providerEventId = req.body?.providerEventId;

    const { payment, alreadyProcessed } = await settlePayment({
      paymentId: req.params.id,
      actor: req.user,
      idempotencyKey,
      providerEventId,
      req
    });

    if (!alreadyProcessed) {
      await sendNotification({
        userId: payment.farmerId._id,
        type: 'PAYMENT_PROCESSED',
        title: 'DBT Payment Deposited in Bank Account',
        message: `Amount ₹${payment.amount.toLocaleString('en-IN')} successfully credited via DBT. Reference: ${payment.reference}.`,
        titleHi: 'डीबीटी भुगतान बैंक खाते में प्रेषित',
        messageHi: `राशि ₹${payment.amount.toLocaleString('en-IN')} डीबीटी द्वारा सफलतापूर्वक खाते में जमा कर दी गई है। संदर्भ: ${payment.reference}।`,
        titlePa: 'ਡੀ.ਬੀ.ਟੀ. ਭੁਗਤਾਨ ਬੈਂਕ ਖਾਤੇ ਵਿੱਚ ਜਮ੍ਹਾਂ',
        messagePa: `ਰਕਮ ₹${payment.amount.toLocaleString('en-IN')} ਡੀ.ਬੀ.ਟੀ. ਰਾਹੀਂ ਸਫਲਤਾਪੂਰਵਕ ਖਾਤੇ ਵਿੱਚ ਪਹੁੰਚ ਗਈ ਹੈ। ਰੈਫ਼ਰੈਂਸ: ${payment.reference}।`
      });
    }

    res.status(200).json({
      message: alreadyProcessed
        ? 'Payment already settled (idempotent request).'
        : 'Payment processed successfully.',
      data: payment
    });
  } catch (error) {
    next(error);
  }
};

const failPaymentHandler = async (req, res, next) => {
  try {
    const { reason, providerEventId } = req.body || {};
    const payment = await failPayment({
      paymentId: req.params.id,
      reason,
      actor: req.user,
      providerEventId,
      req
    });

    res.status(200).json({
      message: 'Payment marked as FAILED and logged to ledger.',
      data: payment
    });
  } catch (error) {
    next(error);
  }
};

const retryPaymentHandler = async (req, res, next) => {
  try {
    const payment = await retryPayment({
      paymentId: req.params.id,
      actor: req.user,
      req
    });

    res.status(200).json({
      message: 'Payment re-queued for DBT retry.',
      data: payment
    });
  } catch (error) {
    next(error);
  }
};

const getPaymentLedgerHandler = async (req, res, next) => {
  try {
    const ledgerData = await getPaymentLedger({
      paymentId: req.params.id,
      user: req.user
    });

    res.status(200).json({ data: ledgerData });
  } catch (error) {
    next(error);
  }
};

const getLedgerReconciliationHandler = async (req, res, next) => {
  try {
    const { centreId } = req.query;
    const reconciliation = await getLedgerReconciliation({ centreId });
    res.status(200).json({ data: reconciliation });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  finalizeProcurement,
  amendProcurementRecord,
  getProcurementRecord,
  getPayments,
  processPayment,
  failPaymentHandler,
  retryPaymentHandler,
  getPaymentLedgerHandler,
  getLedgerReconciliationHandler
};
