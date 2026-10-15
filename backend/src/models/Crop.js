const mongoose = require('mongoose');

const cropSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  nameHindi: { type: String, required: true },
  namePunjabi: { type: String, required: true },
  season: { 
    type: String, 
    enum: ['RABI', 'KHARIF', 'ZAID'], 
    required: true 
  },
  mspPerQuintal: { type: Number, required: true }, // in INR
  maxMoisturePercentage: { type: Number, default: 12.0 },
  maxForeignMatterPercentage: { type: Number, default: 0.75 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Crop', cropSchema);
