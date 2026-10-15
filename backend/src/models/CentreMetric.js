const mongoose = require('mongoose');

const centreMetricSchema = new mongoose.Schema({
  centreId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'ProcurementCentre', 
    required: true 
  },
  date: { type: Date, required: true },
  cropId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Crop' 
  },
  scheduledCount: { type: Number, default: 0 },
  arrivalCount: { type: Number, default: 0 },
  completionCount: { type: Number, default: 0 },
  averageServiceMinutes: { type: Number, default: 22 },
  downtimeMinutes: { type: Number, default: 0 }
}, { timestamps: true });

centreMetricSchema.index({ centreId: 1, date: 1, cropId: 1 }, { unique: true });

module.exports = mongoose.model('CentreMetric', centreMetricSchema);
