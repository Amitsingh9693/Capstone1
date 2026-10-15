const Booking = require('../models/Booking');
const { getCentreQueueStatus, broadcastQueueUpdate } = require('../services/queueService');
const { sendNotification } = require('../services/notificationService');
const { logAuditAction } = require('../middleware/audit');

const getQueue = async (req, res, next) => {
  try {
    const queueData = await getCentreQueueStatus(req.params.id);
    res.status(200).json({ data: queueData });
  } catch (error) {
    next(error);
  }
};

const checkInFarmer = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('farmerId', 'name phone')
      .populate('centreId', 'name');

    if (!booking) {
      return res.status(404).json({
        error: { code: 'BOOKING_NOT_FOUND', message: 'Booking record not found.' }
      });
    }

    if (booking.status !== 'BOOKED') {
      return res.status(400).json({
        error: { code: 'INVALID_STATUS', message: `Cannot check in booking with status ${booking.status}` }
      });
    }

    booking.status = 'CHECKED_IN';
    booking.arrivalAt = new Date();
    await booking.save();

    await logAuditAction({
      req,
      action: 'FARMER_CHECKED_IN',
      resourceType: 'Booking',
      resourceId: booking._id,
      details: { tokenNumber: booking.tokenNumber, centreId: booking.centreId._id }
    });

    await sendNotification({
      userId: booking.farmerId._id,
      type: 'CHECKED_IN',
      title: 'Gate Check-In Verified',
      message: `You are checked in at ${booking.centreId?.name}. Token: ${booking.tokenNumber}. Please wait for your turn.`,
      titleHi: 'चेक-इन सफल हुआ',
      messageHi: `${booking.centreId?.name} पर आपका चेक-इन हो गया है। टोकन: ${booking.tokenNumber}। कृपया अपनी बारी की प्रतीक्षा करें।`,
      titlePa: 'ਚੈੱਕ-ਇਨ ਸਫਲ ਰਿਹਾ',
      messagePa: `${booking.centreId?.name} ਵਿਖੇ ਤੁਹਾਡਾ ਚੈੱਕ-ਇਨ ਹੋ ਗਿਆ ਹੈ। ਟੋਕਨ: ${booking.tokenNumber}। ਕਿਰਪਾ ਕਰਕੇ ਆਪਣੀ ਵਾਰੀ ਦੀ ਉਡੀਕ ਕਰੋ।`
    });

    await broadcastQueueUpdate(booking.centreId._id);

    res.status(200).json({
      message: 'Farmer checked in successfully.',
      data: booking
    });
  } catch (error) {
    next(error);
  }
};

const startService = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('farmerId', 'name phone')
      .populate('centreId', 'name');

    if (!booking) {
      return res.status(404).json({
        error: { code: 'BOOKING_NOT_FOUND', message: 'Booking record not found.' }
      });
    }

    if (booking.status !== 'CHECKED_IN') {
      return res.status(400).json({
        error: { code: 'INVALID_STATUS', message: `Cannot start service from status ${booking.status}. Farmer must be checked in first.` }
      });
    }

    booking.status = 'IN_SERVICE';
    booking.serviceStartedAt = new Date();
    await booking.save();

    await logAuditAction({
      req,
      action: 'SERVICE_STARTED',
      resourceType: 'Booking',
      resourceId: booking._id,
      details: { tokenNumber: booking.tokenNumber }
    });

    await sendNotification({
      userId: booking.farmerId._id,
      type: 'IN_SERVICE',
      title: 'Now Serving: Your Token Called!',
      message: `Token ${booking.tokenNumber} called to Weighbridge / Inspection station at ${booking.centreId?.name}.`,
      titleHi: 'आपकी बारी आ गई!',
      messageHi: `टोकन ${booking.tokenNumber} को धर्मकांटा/जांच केंद्र पर बुलाया गया है।`,
      titlePa: 'ਤੁਹਾਡੀ ਵਾਰੀ ਆ ਗਈ!',
      messagePa: `ਟੋਕਨ ${booking.tokenNumber} ਨੂੰ ਕੰਡੇ/ਜਾਂਚ ਕੇਂਦਰ 'ਤੇ ਬੁਲਾਇਆ ਗਿਆ ਹੈ।`
    });

    await broadcastQueueUpdate(booking.centreId._id);

    res.status(200).json({
      message: 'Service started for token.',
      data: booking
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getQueue,
  checkInFarmer,
  startService
};
