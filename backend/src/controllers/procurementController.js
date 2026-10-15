const Booking = require('../models/Booking');
const ProcurementRecord = require('../models/ProcurementRecord');
const PaymentRecord = require('../models/PaymentRecord');
const Crop = require('../models/Crop');
const { sendNotification } = require('../services/notificationService');
const { broadcastQueueUpdate } = require('../services/queueService');
const { logAuditAction } = require('../middleware/audit');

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

    if (!['CHECKED_IN', 'IN_SERVICE'].includes(booking.status)) {
      return res.status(400).json({
        error: { code: 'INVALID_STATUS', message: `Cannot finalize procurement from booking status ${booking.status}.` }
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

    if (!grossWeightKg || !tareWeightKg) {
      return res.status(400).json({
        error: { code: 'INVALID_INPUT', message: 'Gross and Tare weights are required.' }
      });
    }

    const netWeightKg = Math.max(0, Number(grossWeightKg) - Number(tareWeightKg));
    const crop = booking.cropRegistrationId?.cropId;
    const mspPerQuintal = crop ? crop.mspPerQuintal : 2275;

    // Quality check logic
    const moisture = Number(moistureContentPercent) || 11.5;
    const foreignMatter = Number(foreignMatterPercent) || 0.4;
    let qualityStatus = 'ACCEPTED';

    if (qualityGrade === 'REJECTED' || (crop && moisture > (crop.maxMoisturePercentage + 3))) {
      qualityStatus = 'REJECTED';
    } else if (deductionKg > 0 || (crop && moisture > crop.maxMoisturePercentage)) {
      qualityStatus = 'PARTIALLY_ACCEPTED';
    }

    const acceptedKg = qualityStatus === 'REJECTED' ? 0 : Math.max(0, netWeightKg - Number(deductionKg));
    const acceptedQuintals = Math.round((acceptedKg / 100) * 100) / 100;
    const totalAmount = Math.round(acceptedQuintals * mspPerQuintal);

    // Generate unique receipt number
    const randomReceipt = Math.floor(1000 + Math.random() * 9000);
    const receiptNumber = `J-FORM-2026-${Date.now().toString().slice(-4)}${randomReceipt}`;

    const procurementRecord = await ProcurementRecord.create({
      bookingId: booking._id,
      receiptNumber,
      centreId: booking.centreId._id,
      officerId: req.user._id,
      farmerId: booking.farmerId._id,
      cropId: crop?._id,
      grossWeightKg: Number(grossWeightKg),
      tareWeightKg: Number(tareWeightKg),
      netWeightKg,
      moistureContentPercent: moisture,
      foreignMatterPercent: foreignMatter,
      qualityGrade: qualityGrade || 'GRADE_A',
      qualityStatus,
      acceptedQuantityKg: acceptedKg,
      acceptedQuantityQuintals: acceptedQuintals,
      deductionKg: Number(deductionKg),
      deductionReason,
      rejectionReason,
      mspPerQuintal,
      totalAmount,
      finalizedAt: new Date()
    });

    // Update booking status
    booking.status = 'COMPLETED';
    booking.completedAt = new Date();
    await booking.save();

    // Automatically create pending payment record
    const dbtRef = `PFMS-DBT-2026-${Math.floor(100000 + Math.random() * 900000)}`;
    const paymentRecord = await PaymentRecord.create({
      bookingId: booking._id,
      procurementRecordId: procurementRecord._id,
      farmerId: booking.farmerId._id,
      amount: totalAmount,
      currency: 'INR',
      status: qualityStatus === 'REJECTED' ? 'NOT_INITIATED' : 'PENDING',
      reference: dbtRef,
      bankAccountRef: 'A/C Ending in 6214 (Verified)',
      bankName: 'State Bank of India',
      ifsc: 'SBIN0001245'
    });

    // Audit log
    await logAuditAction({
      req,
      action: 'PROCUREMENT_FINALIZED',
      resourceType: 'ProcurementRecord',
      resourceId: procurementRecord._id,
      details: {
        receiptNumber,
        netWeightKg,
        acceptedQuintals,
        totalAmount,
        qualityStatus
      }
    });

    // Notify farmer
    await sendNotification({
      userId: booking.farmerId._id,
      type: 'PROCUREMENT_FINALIZED',
      title: 'Procurement Certificate Issued (J-Form)',
      message: `Weight: ${acceptedQuintals} qtl accepted at ₹${mspPerQuintal}/qtl. Total Amount: ₹${totalAmount.toLocaleString('en-IN')}. Receipt: ${receiptNumber}.`,
      titleHi: 'जे-फॉर्म रसीद जारी हुई',
      messageHi: `वजन: ${acceptedQuintals} क्विंटल स्वीकृत (दर ₹${mspPerQuintal}/क्विंटल)। कुल राशि: ₹${totalAmount.toLocaleString('en-IN')}। रसीद: ${receiptNumber}।`,
      titlePa: 'ਜੇ-ਫਾਰਮ ਰਸੀਦ ਜਾਰੀ ਹੋਈ',
      messagePa: `ਵਜ਼ਨ: ${acceptedQuintals} ਕੁਇੰਟਲ ਪ੍ਰਵਾਨਿਤ (ਦਰ ₹${mspPerQuintal}/ਕੁਇੰਟਲ)। ਕੁੱਲ ਰਕਮ: ₹${totalAmount.toLocaleString('en-IN')}। ਰਸੀਦ: ${receiptNumber}।`,
      link: `/procurement-records/${procurementRecord._id}`
    });

    await broadcastQueueUpdate(booking.centreId._id);

    res.status(201).json({
      message: 'Procurement record finalized and payment initiated.',
      data: {
        procurementRecord,
        paymentRecord
      }
    });
  } catch (error) {
    next(error);
  }
};

const getProcurementRecord = async (req, res, next) => {
  try {
    const record = await ProcurementRecord.findById(req.params.id)
      .populate('farmerId', 'name phone')
      .populate('centreId')
      .populate('cropId')
      .populate('officerId', 'name phone')
      .populate('bookingId');

    if (!record) {
      return res.status(404).json({
        error: { code: 'RECORD_NOT_FOUND', message: 'Procurement record not found.' }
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

    const payments = await PaymentRecord.find(query)
      .populate('farmerId', 'name phone')
      .populate({
        path: 'procurementRecordId',
        populate: [{ path: 'cropId' }, { path: 'centreId' }]
      })
      .sort({ createdAt: -1 });

    res.status(200).json({ data: payments });
  } catch (error) {
    next(error);
  }
};

const processPayment = async (req, res, next) => {
  try {
    const payment = await PaymentRecord.findById(req.params.id).populate('farmerId');
    if (!payment) {
      return res.status(404).json({
        error: { code: 'PAYMENT_NOT_FOUND', message: 'Payment record not found.' }
      });
    }

    payment.status = 'PROCESSED';
    payment.confirmedAt = new Date();
    await payment.save();

    await logAuditAction({
      req,
      action: 'PAYMENT_PROCESSED',
      resourceType: 'PaymentRecord',
      resourceId: payment._id,
      details: { amount: payment.amount, reference: payment.reference }
    });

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

    res.status(200).json({
      message: 'Payment processed successfully.',
      data: payment
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  finalizeProcurement,
  getProcurementRecord,
  getPayments,
  processPayment
};
