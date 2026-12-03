const ProcurementCentre = require('../models/ProcurementCentre');
const TimeSlot = require('../models/TimeSlot');
const { calculateWaitTimeEstimate } = require('../services/queueService');
const { logAuditAction } = require('../middleware/audit');

const getCentres = async (req, res, next) => {
  try {
    const { district, cropId, facilityType } = req.query;
    const query = { isActive: true };

    if (district) {
      query.district = new RegExp(district, 'i');
    }
    if (cropId) {
      query.supportedCropIds = cropId;
    }
    if (facilityType) {
      query.facilityType = facilityType;
    }

    const centres = await ProcurementCentre.find(query).populate('supportedCropIds');

    // Enrich with live queue wait estimate
    const enriched = await Promise.all(
      centres.map(async (centre) => {
        const wait = await calculateWaitTimeEstimate(centre._id);
        const openSlots = await TimeSlot.countDocuments({
          centreId: centre._id,
          status: 'OPEN',
          date: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) }
        });

        return {
          ...centre.toObject(),
          estimatedWaitMinutes: wait.estimatedWaitMinutes,
          queueLength: wait.queueLength,
          openSlotsCount: openSlots
        };
      })
    );

    res.status(200).json({ data: enriched });
  } catch (error) {
    next(error);
  }
};

const getCentreById = async (req, res, next) => {
  try {
    const centre = await ProcurementCentre.findById(req.params.id).populate('supportedCropIds');
    if (!centre) {
      return res.status(404).json({
        error: { code: 'CENTRE_NOT_FOUND', message: 'Procurement centre not found.' }
      });
    }

    const wait = await calculateWaitTimeEstimate(centre._id);

    res.status(200).json({
      data: {
        ...centre.toObject(),
        waitEstimate: wait
      }
    });
  } catch (error) {
    next(error);
  }
};

const getCentreSchedule = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { date, cropId } = req.query;

    const query = { centreId: id };
    if (cropId) query.cropId = cropId;

    if (date) {
      const targetDate = new Date(date);
      targetDate.setHours(0, 0, 0, 0);
      const nextDate = new Date(targetDate);
      nextDate.setDate(targetDate.getDate() + 1);
      query.date = { $gte: targetDate, $lt: nextDate };
    } else {
      // Default from today onwards
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      query.date = { $gte: startOfDay };
    }

    const slots = await TimeSlot.find(query)
      .populate('cropId', 'name nameHindi namePunjabi')
      .sort({ date: 1, startTime: 1 });

    res.status(200).json({ data: slots });
  } catch (error) {
    next(error);
  }
};

const createSlot = async (req, res, next) => {
  try {
    const { centreId, cropId, date, startTime, endTime, capacity } = req.body;

    const slotDate = new Date(date);
    slotDate.setHours(0, 0, 0, 0);

    const startAt = new Date(date);
    const endAt = new Date(date);

    const slot = await TimeSlot.create({
      centreId,
      cropId,
      date: slotDate,
      startTime,
      endTime,
      startAt,
      endAt,
      capacity: capacity || 15,
      status: 'OPEN'
    });

    await logAuditAction({
      req,
      action: 'SLOT_CREATED',
      resourceType: 'TimeSlot',
      resourceId: slot._id,
      details: { centreId, date, startTime, capacity }
    });

    res.status(201).json({ data: slot });
  } catch (error) {
    next(error);
  }
};

const updateSlot = async (req, res, next) => {
  try {
    const { capacity, status } = req.body;
    const slot = await TimeSlot.findById(req.params.id);
    if (!slot) {
      return res.status(404).json({
        error: { code: 'SLOT_NOT_FOUND', message: 'Time slot not found.' }
      });
    }

    if (capacity !== undefined) slot.capacity = capacity;
    if (status) slot.status = status;
    await slot.save();

    await logAuditAction({
      req,
      action: 'SLOT_UPDATED',
      resourceType: 'TimeSlot',
      resourceId: slot._id,
      details: { capacity, status }
    });

    res.status(200).json({ data: slot });
  } catch (error) {
    next(error);
  }
};

const createCentre = async (req, res, next) => {
  try {
    const centre = await ProcurementCentre.create(req.body);

    await logAuditAction({
      req,
      action: 'CENTRE_CREATED',
      resourceType: 'ProcurementCentre',
      resourceId: centre._id,
      details: { name: centre.name, code: centre.code }
    });

    res.status(201).json({ data: centre });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCentres,
  getCentreById,
  getCentreSchedule,
  createSlot,
  updateSlot,
  createCentre
};
