const Booking = require('../models/Booking');
const ProcurementCentre = require('../models/ProcurementCentre');
const CentreMetric = require('../models/CentreMetric');

let ioInstance = null;

const setQueueSocketIO = (io) => {
  ioInstance = io;
};

/**
 * Calculates estimated wait time for a farmer or token at a center
 */
const calculateWaitTimeEstimate = async (centreId, targetBookingId = null) => {
  const centre = await ProcurementCentre.findById(centreId);
  const activeStations = Math.max(1, centre?.activeWeighbridges || 2);

  // Today's boundaries
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  // Active bookings in queue (CHECKED_IN or IN_SERVICE)
  const activeBookings = await Booking.find({
    centreId,
    status: { $in: ['CHECKED_IN', 'IN_SERVICE'] },
    createdAt: { $gte: startOfDay, $lte: endOfDay }
  }).sort({ arrivalAt: 1, createdAt: 1 });

  const inServiceBooking = activeBookings.find(b => b.status === 'IN_SERVICE');
  const checkedInBookings = activeBookings.filter(b => b.status === 'CHECKED_IN');

  // Baseline average duration per vehicle (e.g. 18-22 mins)
  const avgServiceMinutes = 20;

  let queuePosition = 0;
  let estimatedWaitMinutes = 0;

  if (targetBookingId) {
    const targetIdx = checkedInBookings.findIndex(b => b._id.toString() === targetBookingId.toString());
    if (targetIdx !== -1) {
      queuePosition = targetIdx + 1; // 1-based
    }
  } else {
    queuePosition = checkedInBookings.length;
  }

  // Baseline: Wait = (People ahead / activeStations) * avgServiceMinutes
  const rawWait = Math.ceil((queuePosition * avgServiceMinutes) / activeStations);

  // Apply time of day factor (peak arrivals between 10am - 2pm add 15% queue latency)
  const hour = new Date().getHours();
  const peakMultiplier = (hour >= 10 && hour <= 14) ? 1.15 : 1.0;

  estimatedWaitMinutes = Math.round(rawWait * peakMultiplier);

  // Model uncertainty margin (+/- 5 to 10 mins)
  const uncertaintyMinutes = Math.max(5, Math.round(estimatedWaitMinutes * 0.15));

  return {
    estimatedWaitMinutes,
    uncertaintyRange: [
      Math.max(0, estimatedWaitMinutes - uncertaintyMinutes),
      estimatedWaitMinutes + uncertaintyMinutes
    ],
    queueLength: checkedInBookings.length,
    inServiceCount: inServiceBooking ? 1 : 0,
    activeStations,
    queuePosition,
    currentServingToken: inServiceBooking?.tokenNumber || 'None (Station Open)',
    lastUpdated: new Date()
  };
};

/**
 * Broadcasts updated queue state to connected clients in center room
 */
const broadcastQueueUpdate = async (centreId) => {
  if (!ioInstance) return;

  try {
    const queueData = await getCentreQueueStatus(centreId);
    ioInstance.to(`centre:${centreId}`).emit('queue_update', queueData);
  } catch (error) {
    console.error('[QueueSocket Broadcast Error]:', error.message);
  }
};

/**
 * Returns complete queue snapshot for display screen / dashboard
 */
const getCentreQueueStatus = async (centreId) => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const bookings = await Booking.find({
    centreId,
    status: { $in: ['BOOKED', 'CHECKED_IN', 'IN_SERVICE', 'COMPLETED'] },
    createdAt: { $gte: startOfDay }
  })
  .populate('farmerId', 'name phone')
  .populate('cropRegistrationId')
  .sort({ arrivalAt: 1, createdAt: 1 });

  const inService = bookings.filter(b => b.status === 'IN_SERVICE');
  const checkedIn = bookings.filter(b => b.status === 'CHECKED_IN');
  const bookedToday = bookings.filter(b => b.status === 'BOOKED');
  const completedToday = bookings.filter(b => b.status === 'COMPLETED');

  const waitEst = await calculateWaitTimeEstimate(centreId);

  return {
    centreId,
    nowServing: inService.map(b => ({
      bookingId: b._id,
      tokenNumber: b.tokenNumber,
      farmerName: b.farmerId?.name,
      vehicleNumber: b.vehicleNumber,
      vehicleType: b.vehicleType,
      serviceStartedAt: b.serviceStartedAt
    })),
    waitingQueue: checkedIn.map((b, idx) => ({
      bookingId: b._id,
      tokenNumber: b.tokenNumber,
      farmerName: b.farmerId?.name,
      queuePosition: idx + 1,
      arrivalAt: b.arrivalAt,
      vehicleType: b.vehicleType
    })),
    summary: {
      totalBooked: bookings.length,
      waitingCount: checkedIn.length,
      inServiceCount: inService.length,
      completedCount: completedToday.length,
      estimatedWaitMinutes: waitEst.estimatedWaitMinutes,
      uncertaintyRange: waitEst.uncertaintyRange,
      activeStations: waitEst.activeStations,
      lastUpdated: new Date()
    }
  };
};

module.exports = {
  setQueueSocketIO,
  calculateWaitTimeEstimate,
  broadcastQueueUpdate,
  getCentreQueueStatus
};
