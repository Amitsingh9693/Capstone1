const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  bookingRef: { 
    type: String, 
    required: true, 
    unique: true 
  },
  tokenNumber: { 
    type: String, 
    required: true 
  },
  farmerId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  cropRegistrationId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'CropRegistration', 
    required: true 
  },
  centreId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'ProcurementCentre', 
    required: true 
  },
  slotId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'TimeSlot', 
    required: true 
  },
  vehicleType: { 
    type: String, 
    enum: ['TRACTOR_TROLLEY', 'TRUCK', 'PICKUP', 'BULLOCK_CART'], 
    default: 'TRACTOR_TROLLEY' 
  },
  vehicleNumber: { type: String, default: 'PB-10-XX-1234' },
  estimatedQuantityQuintals: { type: Number, required: true },
  status: { 
    type: String, 
    enum: ['BOOKED', 'CHECKED_IN', 'IN_SERVICE', 'COMPLETED', 'CANCELLED', 'NO_SHOW'], 
    default: 'BOOKED' 
  },
  idempotencyKey: { type: String, index: true },
  arrivalAt: { type: Date },
  serviceStartedAt: { type: Date },
  completedAt: { type: Date },
  cancelledAt: { type: Date },
  cancellationReason: { type: String },
  cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  cancelledByRole: { type: String, enum: ['FARMER', 'OFFICER', 'ADMIN', 'SYSTEM'] },
  noShowAt: { type: Date },
  noShowReason: { type: String }
}, { timestamps: true });

bookingSchema.index({ farmerId: 1, createdAt: -1 });
bookingSchema.index({ slotId: 1, status: 1 });
bookingSchema.index({ centreId: 1, status: 1, createdAt: -1 });
bookingSchema.index({ centreId: 1, tokenNumber: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
