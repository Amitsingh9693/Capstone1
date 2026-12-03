const Booking = require('../models/Booking');
const { createBooking, cancelBooking, markNoShow } = require('../services/bookingService');
const { calculateWaitTimeEstimate } = require('../services/queueService');

const bookSlot = async (req, res, next) => {
  try {
    const {
      cropRegistrationId,
      centreId,
      slotId,
      vehicleType,
      vehicleNumber,
      estimatedQuantityQuintals
    } = req.body;

    const idempotencyKey = req.headers['idempotency-key'] || req.body.idempotencyKey;

    if (!cropRegistrationId || !centreId || !slotId) {
      return res.status(400).json({
        error: { code: 'INVALID_INPUT', message: 'Crop registration, centre, and slot are required.' }
      });
    }

    const { booking, isDuplicate } = await createBooking({
      farmerId: req.user._id,
      cropRegistrationId,
      centreId,
      slotId,
      vehicleType,
      vehicleNumber,
      estimatedQuantityQuintals,
      idempotencyKey,
      req
    });

    const populated = await Booking.findById(booking._id)
      .populate('centreId')
      .populate('slotId')
      .populate({
        path: 'cropRegistrationId',
        populate: { path: 'cropId' }
      });

    res.status(isDuplicate ? 200 : 201).json({
      data: populated,
      message: isDuplicate ? 'Existing booking returned (idempotent request).' : 'Booking reserved successfully.'
    });
  } catch (error) {
    next(error);
  }
};

const getBookings = async (req, res, next) => {
  try {
    const query = {};

    if (req.user.role === 'FARMER') {
      query.farmerId = req.user._id;
    } else if (req.user.role === 'OFFICER' && req.user.assignedCentreId) {
      query.centreId = req.user.assignedCentreId;
    }

    const { status, centreId, date } = req.query;
    if (status) query.status = status;
    if (centreId) query.centreId = centreId;
    if (date) {
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);
      query.createdAt = { $gte: start, $lte: end };
    }

    const bookings = await Booking.find(query)
      .populate('farmerId', 'name phone')
      .populate('centreId', 'name district address')
      .populate('slotId')
      .populate({
        path: 'cropRegistrationId',
        populate: { path: 'cropId' }
      })
      .sort({ createdAt: -1 });

    res.status(200).json({ data: bookings });
  } catch (error) {
    next(error);
  }
};

const getBookingById = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('farmerId', 'name phone')
      .populate('centreId')
      .populate('slotId')
      .populate({
        path: 'cropRegistrationId',
        populate: { path: 'cropId' }
      });

    if (!booking) {
      return res.status(404).json({
        error: { code: 'BOOKING_NOT_FOUND', message: 'Booking not found.' }
      });
    }

    // Role check: farmer can only view their own booking
    if (req.user.role === 'FARMER' && booking.farmerId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        error: { code: 'FORBIDDEN', message: 'Access denied to this booking.' }
      });
    }

    const wait = await calculateWaitTimeEstimate(booking.centreId._id, booking._id);

    res.status(200).json({
      data: {
        ...booking.toObject(),
        waitEstimate: wait
      }
    });
  } catch (error) {
    next(error);
  }
};

const cancelBookingHandler = async (req, res, next) => {
  try {
    const { reason } = req.body || {};
    const { booking, alreadyCancelled } = await cancelBooking({
      bookingId: req.params.id,
      userId: req.user._id,
      userRole: req.user.role,
      reason,
      req
    });

    res.status(200).json({
      message: alreadyCancelled ? 'Booking was already cancelled.' : 'Booking cancelled successfully.',
      data: booking
    });
  } catch (error) {
    next(error);
  }
};

const markNoShowHandler = async (req, res, next) => {
  try {
    const { reason } = req.body || {};
    const { booking, alreadyMarked } = await markNoShow({
      bookingId: req.params.id,
      userId: req.user._id,
      userRole: req.user.role,
      reason,
      req
    });

    res.status(200).json({
      message: alreadyMarked ? 'Booking was already marked NO_SHOW.' : 'Booking marked as NO_SHOW.',
      data: booking
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  bookSlot,
  getBookings,
  getBookingById,
  cancelBookingHandler,
  markNoShowHandler
};
