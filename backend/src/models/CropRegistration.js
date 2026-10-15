const mongoose = require('mongoose');

const cropRegistrationSchema = new mongoose.Schema({
  farmerId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  cropId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Crop', 
    required: true 
  },
  season: { type: String, required: true },
  year: { type: Number, required: true, default: 2026 },
  areaAcres: { type: Number, required: true, min: 0.1 },
  expectedQuantityQuintals: { type: Number, required: true, min: 1 },
  khasraNumber: { type: String, required: true },
  sownDate: { type: Date },
  status: { 
    type: String, 
    enum: ['SUBMITTED', 'VERIFIED', 'REJECTED'], 
    default: 'VERIFIED' 
  }
}, { timestamps: true });

cropRegistrationSchema.index({ farmerId: 1, cropId: 1, season: 1, year: 1 });

module.exports = mongoose.model('CropRegistration', cropRegistrationSchema);
