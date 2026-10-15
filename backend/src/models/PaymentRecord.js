const mongoose = require('mongoose');

const paymentRecordSchema = new mongoose.Schema({
  bookingId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Booking', 
    required: true,
    unique: true
  },
  procurementRecordId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'ProcurementRecord', 
    required: true 
  },
  farmerId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  status: { 
    type: String, 
    enum: ['NOT_INITIATED', 'PENDING', 'PROCESSED', 'FAILED', 'UNKNOWN'], 
    default: 'PENDING' 
  },
  reference: { type: String, required: true },
  bankAccountRef: { type: String },
  bankName: { type: String, default: 'State Bank of India' },
  ifsc: { type: String, default: 'SBIN0001245' },
  confirmedAt: { type: Date },
  failureReason: { type: String },
  providerEventId: { type: String }
}, { timestamps: true });

paymentRecordSchema.index({ farmerId: 1, createdAt: -1 });
paymentRecordSchema.index({ status: 1 });

module.exports = mongoose.model('PaymentRecord', paymentRecordSchema);
