const Booking = require('../models/Booking');
const TimeSlot = require('../models/TimeSlot');
const ProcurementCentre = require('../models/ProcurementCentre');
const CropRegistration = require('../models/CropRegistration');
const { sendNotification } = require('./notificationService');
const { broadcastQueueUpdate } = require('./queueService');
const { logAuditAction } = require('../middleware/audit');

/**
 * Creates a new booking with concurrency-safe atomic capacity reservation
 */
const createBooking = async ({
  farmerId,
  cropRegistrationId,
  centreId,
  slotId,
  vehicleType,
  vehicleNumber,
  estimatedQuantityQuintals,
  idempotencyKey,
  req
}) => {
  // 1. Idempotency Check: prevent duplicate bookings on network retries
  if (idempotencyKey) {
    const existing = await Booking.findOne({ idempotencyKey, farmerId })
      .populate('centreId', 'name address district')
      .populate('slotId');
    if (existing) {
      return { booking: existing, isDuplicate: true };
    }
  }

  // 2. Validate Crop Registration exists and belongs to this farmer
  const cropReg = await CropRegistration.findOne({ _id: cropRegistrationId, farmerId })
    .populate('cropId');
  if (!cropReg) {
    const error = new Error('Crop registration not found or does not belong to this farmer.');
    error.statusCode = 404;
    error.code = 'CROP_REG_NOT_FOUND';
    throw error;
  }

  // 3. Concurrency-Safe Atomic Capacity Reservation
  // Find slot where bookedCount < capacity and status is 'OPEN'
  const slot = await TimeSlot.findOneAndUpdate(
    {
      _id: slotId,
      centreId,
      status: 'OPEN',
      $expr: { $lt: ['$bookedCount', '$capacity'] }
    },
    {
      $inc: { bookedCount: 1 }
    },
    { new: true }
  );

  if (!slot) {
    const error = new Error('This time slot is fully booked or no longer open. Please select another slot.');
    error.statusCode = 409;
    error.code = 'SLOT_FULL';
    throw error;
  }

  // If slot reached capacity, mark it as FULL
  if (slot.bookedCount >= slot.capacity) {
    await TimeSlot.findByIdAndUpdate(slotId, { status: 'FULL' });
  }

  // 4. Generate unique Booking Reference and Token Number
  const timestamp = Date.now().toString().slice(-5);
  const randomSuffix = Math.floor(100 + Math.random() * 900);
  const bookingRef = `BK-2026-${timestamp}${randomSuffix}`;

  // Token number e.g. "A-014" or "TK-042"
  const totalBookingsToday = await Booking.countDocuments({
    centreId,
    createdAt: {
      $gte: new Date(new Date().setHours(0, 0, 0, 0)),
      $lte: new Date(new Date().setHours(23, 59, 59, 999))
    }
  });
  const tokenNumber = `TK-${String(totalBookingsToday + 1).padStart(3, '0')}`;

  // 5. Create Booking Document
  const booking = await Booking.create({
    bookingRef,
    tokenNumber,
    farmerId,
    cropRegistrationId,
    centreId,
    slotId,
    vehicleType: vehicleType || 'TRACTOR_TROLLEY',
    vehicleNumber: vehicleNumber || 'PB-10-XX-0000',
    estimatedQuantityQuintals: estimatedQuantityQuintals || cropReg.expectedQuantityQuintals,
    status: 'BOOKED',
    idempotencyKey
  });

  const centre = await ProcurementCentre.findById(centreId);

  // 6. Audit Log
  await logAuditAction({
    req,
    actor: { _id: farmerId, role: 'FARMER' },
    action: 'BOOKING_CREATED',
    resourceType: 'Booking',
    resourceId: booking._id,
    details: { bookingRef, tokenNumber, slotId, centreName: centre?.name }
  });

  // 7. Dispatch Notification & SMS
  await sendNotification({
    userId: farmerId,
    type: 'BOOKING_CONFIRMED',
    title: 'Slot Confirmed!',
    message: `Your slot at ${centre?.name} is confirmed for ${slot.startTime} - ${slot.endTime}. Token: ${tokenNumber}.`,
    titleHi: 'स्लॉट बुक हुआ!',
    messageHi: `${centre?.name} पर आपका स्लॉट ${slot.startTime} - ${slot.endTime} के लिए पक्का हो गया है। टोकन: ${tokenNumber}।`,
    titlePa: 'ਸਲਾਟ ਬੁੱਕ ਹੋ ਗਿਆ!',
    messagePa: `${centre?.name} ਵਿਖੇ ਤੁਹਾਡਾ ਸਲਾਟ ${slot.startTime} - ${slot.endTime} ਲਈ ਕਨਫਰਮ ਹੋ ਗਿਆ ਹੈ। ਟੋਕਨ: ${tokenNumber}।`,
    link: `/bookings/${booking._id}`
  });

  await broadcastQueueUpdate(centreId);

  return { booking, isDuplicate: false };
};

/**
 * Cancels a booking according to policy and releases slot capacity idempotently
 */
const cancelBooking = async ({ bookingId, userId, userRole, reason, req }) => {
  const query = { _id: bookingId };
  // If farmer, ensure they own the booking
  if (userRole === 'FARMER') {
    query.farmerId = userId;
  }

  const booking = await Booking.findOne(query);
  if (!booking) {
    const error = new Error('Booking not found or you are not authorized to cancel it.');
    error.statusCode = 404;
    error.code = 'BOOKING_NOT_FOUND';
    throw error;
  }

  // Only BOOKED state can be cancelled
  if (booking.status !== 'BOOKED') {
    const error = new Error(`Cannot cancel booking with current status: ${booking.status}`);
    error.statusCode = 400;
    error.code = 'INVALID_STATUS_TRANSITION';
    throw error;
  }

  booking.status = 'CANCELLED';
  booking.cancelledAt = new Date();
  booking.cancellationReason = reason || 'Cancelled by farmer';
  await booking.save();

  // Atomically decrement slot bookedCount and reopen slot if it was FULL
  const slot = await TimeSlot.findOneAndUpdate(
    { _id: booking.slotId, bookedCount: { $gt: 0 } },
    { $inc: { bookedCount: -1 } },
    { new: true }
  );

  if (slot && slot.status === 'FULL') {
    await TimeSlot.findByIdAndUpdate(slot._id, { status: 'OPEN' });
  }

  // Audit
  await logAuditAction({
    req,
    action: 'BOOKING_CANCELLED',
    resourceType: 'Booking',
    resourceId: booking._id,
    details: { reason, slotId: booking.slotId }
  });

  // Notification
  await sendNotification({
    userId: booking.farmerId,
    type: 'CANCELLATION',
    title: 'Booking Cancelled',
    message: `Booking ${booking.bookingRef} has been cancelled and slot released.`,
    titleHi: 'बुकिंग रद्द कर दी गई',
    messageHi: `बुकिंग ${booking.bookingRef} रद्द कर दी गई है।`,
    titlePa: 'ਬੁਕਿੰਗ ਰੱਦ ਕੀਤੀ ਗਈ',
    messagePa: `ਬੁਕਿੰਗ ${booking.bookingRef} ਰੱਦ ਕਰ ਦਿੱਤੀ ਗਈ ਹੈ।`
  });

  await broadcastQueueUpdate(booking.centreId);

  return booking;
};

module.exports = {
  createBooking,
  cancelBooking
};
