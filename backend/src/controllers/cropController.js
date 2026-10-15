const Crop = require('../models/Crop');
const CropRegistration = require('../models/CropRegistration');
const { logAuditAction } = require('../middleware/audit');

const getCrops = async (req, res, next) => {
  try {
    const crops = await Crop.find({ isActive: true });
    res.status(200).json({ data: crops });
  } catch (error) {
    next(error);
  }
};

const createCrop = async (req, res, next) => {
  try {
    const { name, nameHindi, namePunjabi, season, mspPerQuintal, maxMoisturePercentage, maxForeignMatterPercentage } = req.body;
    const crop = await Crop.create({
      name,
      nameHindi,
      namePunjabi,
      season,
      mspPerQuintal,
      maxMoisturePercentage,
      maxForeignMatterPercentage
    });

    await logAuditAction({
      req,
      action: 'CROP_CREATED',
      resourceType: 'Crop',
      resourceId: crop._id,
      details: { name, mspPerQuintal }
    });

    res.status(201).json({ data: crop });
  } catch (error) {
    next(error);
  }
};

const registerCrop = async (req, res, next) => {
  try {
    const { cropId, season, year, areaAcres, expectedQuantityQuintals, khasraNumber } = req.body;

    if (!cropId || !areaAcres || !expectedQuantityQuintals || !khasraNumber) {
      return res.status(400).json({
        error: { code: 'INVALID_INPUT', message: 'All crop registration fields are required.' }
      });
    }

    const registration = await CropRegistration.create({
      farmerId: req.user._id,
      cropId,
      season: season || 'RABI',
      year: year || 2026,
      areaAcres,
      expectedQuantityQuintals,
      khasraNumber,
      status: 'VERIFIED'
    });

    const populated = await CropRegistration.findById(registration._id).populate('cropId');

    await logAuditAction({
      req,
      action: 'CROP_REGISTERED',
      resourceType: 'CropRegistration',
      resourceId: registration._id,
      details: { cropId, areaAcres, expectedQuantityQuintals }
    });

    res.status(201).json({ data: populated });
  } catch (error) {
    next(error);
  }
};

const getCropRegistrations = async (req, res, next) => {
  try {
    const query = {};
    if (req.user.role === 'FARMER') {
      query.farmerId = req.user._id;
    }

    const registrations = await CropRegistration.find(query)
      .populate('cropId')
      .populate('farmerId', 'name phone')
      .sort({ createdAt: -1 });

    res.status(200).json({ data: registrations });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCrops,
  createCrop,
  registerCrop,
  getCropRegistrations
};
