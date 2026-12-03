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

const CANCELLATION_CUTOFF_MINUTES = Number(process.env.CANCELLATION_CUTOFF_MINUTES ?? 60);
const BOOKING_GRACE_MINUTES = 10;

const createHttpError = (message, statusCode = 400, code = 'INVALID_REQUEST') => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
};

/**
 * Atomically releases slot capacity and reopens FULL slots if slot window has not ended
 */
const releaseSlotCapacity = async (slotId) => {
  const slot = await TimeSlot.findOneAndUpdate(
    { _id: slotId, bookedCount: { $gt: 0 } },
    { $inc: { bookedCount: -1 } },
    { new: true }
  );

  if (slot && slot.status === 'FULL' && slot.bookedCount < slot.capacity && new Date(slot.endAt) > new Date()) {
    await TimeSlot.findOneAndUpdate(
      { _id: slot._id, status: 'FULL' },
      { $set: { status: 'OPEN' } }
    );
  }

  return slot;
};

/**
 * Cancels a booking according to role/cutoff policy and releases slot capacity atomically & idempotently
 */
const cancelBooking = async ({ bookingId, userId, userRole, reason, req }) => {
  const query = { _id: bookingId };
  if (userRole === 'FARMER') {
    query.farmerId = userId;
  }

  const booking = await Booking.findOne(query).populate('slotId');
  if (!booking) {
    throw createHttpError('Booking not found or you are not authorized to cancel it.', 404, 'BOOKING_NOT_FOUND');
  }

  if (
    userRole === 'OFFICER' &&
    req?.user?.assignedCentreId &&
    booking.centreId.toString() !== req.user.assignedCentreId.toString()
  ) {
    throw createHttpError('You can only cancel bookings at your assigned procurement centre.', 403, 'FORBIDDEN');
  }

  // Idempotent return if already cancelled
  if (booking.status === 'CANCELLED') {
    return { booking, alreadyCancelled: true };
  }

  const allowedStatuses = userRole === 'FARMER' ? ['BOOKED'] : ['BOOKED', 'CHECKED_IN'];
  if (!allowedStatuses.includes(booking.status)) {
    throw createHttpError(
      `Cannot cancel booking with current status: ${booking.status}`,
      400,
      'INVALID_STATUS_TRANSITION'
    );
  }

  if (userRole !== 'FARMER' && (!reason || !String(reason).trim())) {
    throw createHttpError('Cancellation reason is required for officer/admin override.', 400, 'REASON_REQUIRED');
  }

  // Enforce farmer cancellation cutoff unless within short booking grace period
  if (userRole === 'FARMER' && booking.slotId?.startAt) {
    const now = Date.now();
    const slotStartMs = new Date(booking.slotId.startAt).getTime();
    const slotEndMs = new Date(booking.slotId.endAt || booking.slotId.startAt).getTime();
    const cutoffMs = CANCELLATION_CUTOFF_MINUTES * 60 * 1000;
    const graceDeadlineMs = new Date(booking.createdAt).getTime() + BOOKING_GRACE_MINUTES * 60 * 1000;

    const withinGrace = now <= graceDeadlineMs && now < slotEndMs;
    if (!withinGrace && now > slotStartMs - cutoffMs) {
      throw createHttpError(
        `Farmer cancellation window closed (${CANCELLATION_CUTOFF_MINUTES} mins before slot start). Contact the Mandi Officer desk for override.`,
        400,
        'CANCELLATION_WINDOW_CLOSED'
      );
    }
  }

  const previousStatus = booking.status;
  const finalReason = reason ? String(reason).trim() : 'Cancelled by farmer';

  // Atomic conditional status transition prevents double-decrement on concurrent requests
  const updatedBooking = await Booking.findOneAndUpdate(
    { _id: booking._id, status: previousStatus },
    {
      $set: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
        cancelledBy: userId,
        cancelledByRole: userRole || 'FARMER',
        cancellationReason: finalReason
      }
    },
    { new: true }
  );

  if (!updatedBooking) {
    const latest = await Booking.findById(booking._id);
    if (latest?.status === 'CANCELLED') {
      return { booking: latest, alreadyCancelled: true };
    }
    throw createHttpError('Booking status changed concurrently. Please refresh.', 409, 'CONCURRENT_MODIFICATION');
  }

  try {
    await releaseSlotCapacity(booking.slotId?._id || booking.slotId);
  } catch (err) {
    // Compensating rollback if capacity release fails
    await Booking.findByIdAndUpdate(booking._id, {
      $set: { status: previousStatus },
      $unset: { cancelledAt: 1, cancelledBy: 1, cancelledByRole: 1, cancellationReason: 1 }
    });
    throw err;
  }

  await logAuditAction({
    req,
    actor: req?.user || { _id: userId, role: userRole || 'FARMER' },
    action: 'BOOKING_CANCELLED',
    resourceType: 'Booking',
    resourceId: updatedBooking._id,
    details: {
      previousStatus,
      reason: finalReason,
      slotId: booking.slotId?._id || booking.slotId,
      cancelledByRole: userRole
    }
  });

  await sendNotification({
    userId: updatedBooking.farmerId,
    type: 'CANCELLATION',
    title: 'Booking Cancelled',
    message: `Booking ${updatedBooking.bookingRef} has been cancelled (${finalReason}) and slot capacity released.`,
    titleHi: 'बुकिंग रद्द कर दी गई',
    messageHi: `बुकिंग ${updatedBooking.bookingRef} रद्द कर दी गई है।`,
    titlePa: 'ਬੁਕਿੰਗ ਰੱਦ ਕੀਤੀ ਗਈ',
    messagePa: `ਬੁਕਿੰਗ ${updatedBooking.bookingRef} ਰੱਦ ਕਰ ਦਿੱਤੀ ਗਈ ਹੈ।`
  });

  await broadcastQueueUpdate(updatedBooking.centreId);

  return { booking: updatedBooking, alreadyCancelled: false };
};

/**
 * Marks a BOOKED farmer as NO_SHOW (Officer/Admin) and frees capacity if slot has not ended
 */
const markNoShow = async ({ bookingId, userId, userRole, reason, req }) => {
  const booking = await Booking.findById(bookingId).populate('slotId');
  if (!booking) {
    throw createHttpError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
  }

  if (
    userRole === 'OFFICER' &&
    req?.user?.assignedCentreId &&
    booking.centreId.toString() !== req.user.assignedCentreId.toString()
  ) {
    throw createHttpError('You can only mark no-show for your assigned procurement centre.', 403, 'FORBIDDEN');
  }

  if (booking.status === 'NO_SHOW') {
    return { booking, alreadyMarked: true };
  }

  if (booking.status !== 'BOOKED') {
    throw createHttpError(
      `Only BOOKED reservations can be marked NO_SHOW (current status: ${booking.status}).`,
      400,
      'INVALID_STATUS_TRANSITION'
    );
  }

  const noShowReason = reason ? String(reason).trim() : 'Farmer did not arrive within scheduled slot window';
  const updatedBooking = await Booking.findOneAndUpdate(
    { _id: booking._id, status: 'BOOKED' },
    {
      $set: {
        status: 'NO_SHOW',
        noShowAt: new Date(),
        noShowReason
      }
    },
    { new: true }
  );

  if (!updatedBooking) {
    throw createHttpError('Booking status changed concurrently.', 409, 'CONCURRENT_MODIFICATION');
  }

  if (!booking.slotId?.endAt || new Date(booking.slotId.endAt) > new Date()) {
    await releaseSlotCapacity(booking.slotId?._id || booking.slotId);
  }

  await logAuditAction({
    req,
    actor: req?.user || { _id: userId, role: userRole || 'OFFICER' },
    action: 'BOOKING_MARKED_NO_SHOW',
    resourceType: 'Booking',
    resourceId: updatedBooking._id,
    details: { tokenNumber: updatedBooking.tokenNumber, reason: noShowReason }
  });

  await sendNotification({
    userId: updatedBooking.farmerId,
    type: 'NO_SHOW',
    title: 'Booking Marked No-Show',
    message: `Booking ${updatedBooking.bookingRef} (Token ${updatedBooking.tokenNumber}) was marked NO_SHOW. Please reserve a new slot.`,
    titleHi: 'बुकिंग अनुपस्थित दर्ज की गई',
    messageHi: `बुकिंग ${updatedBooking.bookingRef} समय पर न पहुंचने के कारण अनुपस्थित दर्ज की गई है।`,
    titlePa: 'ਬੁਕਿੰਗ ਗੈਰ-ਹਾਜ਼ਰ ਦਰਜ ਕੀਤੀ ਗਈ',
    messagePa: `ਬੁਕਿੰਗ ${updatedBooking.bookingRef} ਸਮੇਂ ਸਿਰ ਨਾ ਪਹੁੰਚਣ ਕਾਰਨ ਗੈਰ-ਹਾਜ਼ਰ ਦਰਜ ਕੀਤੀ ਗਈ ਹੈ।`
  });

  await broadcastQueueUpdate(updatedBooking.centreId);

  return { booking: updatedBooking, alreadyMarked: false };
};

module.exports = {
  createBooking,
  cancelBooking,
  markNoShow
};
