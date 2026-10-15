const mongoose = require('mongoose');

const farmerProfileSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true, 
    unique: true 
  },
  aadhaarRef: { type: String, default: 'XXXX-XXXX-9821' },
  farmerIdRef: { type: String, required: true, unique: true },
  village: { type: String, required: true },
  block: { type: String, required: true },
  district: { type: String, required: true },
  state: { type: String, default: 'Punjab' },
  landHoldingAcres: { type: Number, required: true, min: 0.1 },
  bankAccountRef: { type: String, default: 'A/C Ending in 6214' },
  bankName: { type: String, default: 'State Bank of India' },
  ifsc: { type: String, default: 'SBIN0001245' },
  verificationStatus: { 
    type: String, 
    enum: ['PENDING', 'VERIFIED', 'REJECTED'], 
    default: 'VERIFIED' 
  },
  verifiedAt: { type: Date, default: Date.now }
}, { timestamps: true });

farmerProfileSchema.index({ userId: 1 });
farmerProfileSchema.index({ district: 1 });

module.exports = mongoose.model('FarmerProfile', farmerProfileSchema);
