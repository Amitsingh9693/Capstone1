const User = require('../models/User');
const ProcurementCentre = require('../models/ProcurementCentre');
const Booking = require('../models/Booking');
const ProcurementRecord = require('../models/ProcurementRecord');
const PaymentRecord = require('../models/PaymentRecord');
const AuditLog = require('../models/AuditLog');
const TimeSlot = require('../models/TimeSlot');

const getAnalytics = async (req, res, next) => {
  try {
    const totalFarmers = await User.countDocuments({ role: 'FARMER' });
    const totalCentres = await ProcurementCentre.countDocuments({ isActive: true });
    const totalBookings = await Booking.countDocuments();

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const todayBookings = await Booking.countDocuments({ createdAt: { $gte: startOfDay } });

    const procurementRecords = await ProcurementRecord.find();
    const totalAcceptedQuintals = procurementRecords.reduce((sum, r) => sum + (r.acceptedQuantityQuintals || 0), 0);
    const totalProcurementValue = procurementRecords.reduce((sum, r) => sum + (r.totalAmount || 0), 0);

    const payments = await PaymentRecord.find();
    const totalDisbursed = payments.filter(p => p.status === 'PROCESSED').reduce((sum, p) => sum + (p.amount || 0), 0);
    const totalPendingPayout = payments.filter(p => p.status === 'PENDING').reduce((sum, p) => sum + (p.amount || 0), 0);

    // Status breakdown
    const statusCounts = await Booking.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Crop-wise accepted volume
    const cropBreakdown = await ProcurementRecord.aggregate([
      {
        $group: {
          _id: '$cropId',
          totalQuintals: { $sum: '$acceptedQuantityQuintals' },
          totalAmount: { $sum: '$totalAmount' },
          recordsCount: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'crops',
          localField: '_id',
          foreignField: '_id',
          as: 'cropInfo'
        }
      },
      { $unwind: '$cropInfo' }
    ]);

    res.status(200).json({
      data: {
        summary: {
          totalFarmers,
          totalCentres,
          totalBookings,
          todayBookings,
          totalAcceptedQuintals: Math.round(totalAcceptedQuintals * 10) / 10,
          totalProcurementValue,
          totalDisbursed,
          totalPendingPayout
        },
        statusBreakdown: statusCounts.reduce((acc, curr) => {
          acc[curr._id] = curr.count;
          return acc;
        }, {}),
        cropBreakdown: cropBreakdown.map(c => ({
          cropName: c.cropInfo.name,
          totalQuintals: Math.round(c.totalQuintals * 10) / 10,
          totalAmount: c.totalAmount,
          count: c.recordsCount
        }))
      }
    });
  } catch (error) {
    next(error);
  }
};

const getAuditLogs = async (req, res, next) => {
  try {
    const { action, resourceType, page = 1, limit = 50 } = req.query;
    const query = {};
    if (action) query.action = action;
    if (resourceType) query.resourceType = resourceType;

    const skip = (Number(page) - 1) * Number(limit);
    const total = await AuditLog.countDocuments(query);
    const logs = await AuditLog.find(query)
      .populate('actorId', 'name phone role')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.status(200).json({
      data: {
        total,
        page: Number(page),
        limit: Number(limit),
        logs
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAnalytics,
  getAuditLogs
};
