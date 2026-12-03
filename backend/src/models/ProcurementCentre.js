const mongoose = require('mongoose');

const procurementCentreSchema = new mongoose.Schema({
  name: { type: String, required: true },
  code: { type: String, required: true, unique: true },
  facilityType: {
    type: String,
    enum: ['MANDI', 'COOL_STORAGE'],
    default: 'MANDI'
  },
  district: { type: String, required: true },
  state: { type: String, default: 'Punjab' },
  address: { type: String, required: true },
  coordinates: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  supportedCropIds: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Crop' 
  }],
  openingHours: { type: String, default: '08:00 AM - 06:00 PM' },
  dailyCapacityQuintals: { type: Number, default: 2000 },
  activeWeighbridges: { type: Number, default: 2 },
  storageTemperatureRange: { type: String },
  contactPhone: { type: String, default: '+91-161-2401923' },
  officerInCharge: { type: String, default: 'Sh. Gurpreet Singh (AMO)' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

procurementCentreSchema.index({ district: 1, isActive: 1 });

module.exports = mongoose.model('ProcurementCentre', procurementCentreSchema);
