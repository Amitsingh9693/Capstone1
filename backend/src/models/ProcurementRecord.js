const mongoose = require('mongoose');

const amendmentSchema = new mongoose.Schema({
  amendedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  amendedAt: { type: Date, default: Date.now },
  reason: { type: String, required: true },
  previousValues: { type: Object }
});

const procurementRecordSchema = new mongoose.Schema({
  bookingId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Booking', 
    required: true, 
    unique: true 
  },
  receiptNumber: { 
    type: String, 
    required: true, 
    unique: true 
  },
  centreId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'ProcurementCentre', 
    required: true 
  },
  officerId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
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
  grossWeightKg: { type: Number, required: true },
  tareWeightKg: { type: Number, required: true },
  netWeightKg: { type: Number, required: true },
  moistureContentPercent: { type: Number, required: true },
  foreignMatterPercent: { type: Number, default: 0.5 },
  qualityGrade: { 
    type: String, 
    enum: ['GRADE_A', 'FAQ', 'UNDER_SIZED', 'REJECTED'], 
    default: 'GRADE_A' 
  },
  qualityStatus: { 
    type: String, 
    enum: ['ACCEPTED', 'PARTIALLY_ACCEPTED', 'REJECTED'], 
    required: true 
  },
  acceptedQuantityKg: { type: Number, required: true },
  acceptedQuantityQuintals: { type: Number, required: true },
  deductionKg: { type: Number, default: 0 },
  deductionReason: { type: String },
  rejectionReason: { type: String },
  mspPerQuintal: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
  payoutBreakdown: {
    grossValueBeforeDeductions: { type: Number },
    moistureDeductionKg: { type: Number, default: 0 },
    foreignMatterDeductionKg: { type: Number, default: 0 },
    manualDeductionKg: { type: Number, default: 0 },
    gradeMultiplier: { type: Number, default: 1 },
    effectiveRatePerQuintal: { type: Number },
    totalDeductionValue: { type: Number, default: 0 }
  },
  finalizedAt: { type: Date, default: Date.now },
  amendments: [amendmentSchema]
}, { timestamps: true });

procurementRecordSchema.index({ farmerId: 1, finalizedAt: -1 });
procurementRecordSchema.index({ centreId: 1, finalizedAt: -1 });

module.exports = mongoose.model('ProcurementRecord', procurementRecordSchema);
