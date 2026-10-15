const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const FarmerProfile = require('../models/FarmerProfile');
const { JWT_SECRET } = require('../middleware/auth');
const { logAuditAction } = require('../middleware/audit');

const register = async (req, res, next) => {
  try {
    const { name, phone, email, password, role, preferredLanguage, village, block, district, landHoldingAcres } = req.body;

    if (!name || !phone || !password) {
      return res.status(400).json({
        error: { code: 'INVALID_INPUT', message: 'Name, phone, and password are required.' }
      });
    }

    const existingUser = await User.findOne({ phone: phone.trim() });
    if (existingUser) {
      return res.status(409).json({
        error: { code: 'PHONE_EXISTS', message: 'An account with this phone number already exists.' }
      });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      name: name.trim(),
      phone: phone.trim(),
      email: email ? email.trim() : undefined,
      password: passwordHash,
      role: role || 'FARMER',
      preferredLanguage: preferredLanguage || 'en'
    });

    // If role is FARMER, create FarmerProfile
    let profile = null;
    if (user.role === 'FARMER') {
      const randomFarmerId = `PB-FMR-2026-${Math.floor(10000 + Math.random() * 90000)}`;
      profile = await FarmerProfile.create({
        userId: user._id,
        farmerIdRef: randomFarmerId,
        village: village || 'Raikot',
        block: block || 'Ludhiana-II',
        district: district || 'Ludhiana',
        state: 'Punjab',
        landHoldingAcres: landHoldingAcres || 4.5,
        verificationStatus: 'VERIFIED'
      });
    }

    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

    await logAuditAction({
      req,
      actor: user,
      action: 'USER_REGISTERED',
      resourceType: 'User',
      resourceId: user._id,
      details: { role: user.role, phone: user.phone }
    });

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        preferredLanguage: user.preferredLanguage,
        assignedCentreId: user.assignedCentreId,
        farmerProfile: profile
      }
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { phone, password } = req.body;

    if (!phone || !password) {
      return res.status(400).json({
        error: { code: 'INVALID_INPUT', message: 'Phone and password are required.' }
      });
    }

    const user = await User.findOne({ phone: phone.trim() });
    if (!user) {
      return res.status(401).json({
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid phone number or password.' }
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid phone number or password.' }
      });
    }

    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

    let farmerProfile = null;
    if (user.role === 'FARMER') {
      farmerProfile = await FarmerProfile.findOne({ userId: user._id });
    }

    await logAuditAction({
      req,
      actor: user,
      action: 'USER_LOGIN',
      resourceType: 'User',
      resourceId: user._id
    });

    res.status(200).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        preferredLanguage: user.preferredLanguage,
        assignedCentreId: user.assignedCentreId,
        farmerProfile
      }
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password').populate('assignedCentreId');
    let farmerProfile = null;
    if (user.role === 'FARMER') {
      farmerProfile = await FarmerProfile.findOne({ userId: user._id });
    }

    res.status(200).json({
      user: {
        id: user._id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        preferredLanguage: user.preferredLanguage,
        assignedCentre: user.assignedCentreId,
        farmerProfile
      }
    });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const { name, preferredLanguage, village, district, landHoldingAcres } = req.body;
    const user = await User.findById(req.user._id);

    if (name) user.name = name.trim();
    if (preferredLanguage) user.preferredLanguage = preferredLanguage;
    await user.save();

    let profile = null;
    if (user.role === 'FARMER') {
      profile = await FarmerProfile.findOne({ userId: user._id });
      if (profile) {
        if (village) profile.village = village;
        if (district) profile.district = district;
        if (landHoldingAcres) profile.landHoldingAcres = landHoldingAcres;
        await profile.save();
      }
    }

    res.status(200).json({
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        name: user.name,
        preferredLanguage: user.preferredLanguage,
        farmerProfile: profile
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile
};
