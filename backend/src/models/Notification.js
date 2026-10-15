const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  titleHi: { type: String },
  messageHi: { type: String },
  titlePa: { type: String },
  messagePa: { type: String },
  type: { 
    type: String, 
    enum: [
      'BOOKING_CONFIRMED', 
      'QUEUE_ALERT', 
      'CHECKED_IN', 
      'IN_SERVICE', 
      'PROCUREMENT_FINALIZED', 
      'PAYMENT_PROCESSED', 
      'CANCELLATION'
    ], 
    default: 'QUEUE_ALERT' 
  },
  read: { type: Boolean, default: false },
  link: { type: String },
  smsStatus: { type: String, enum: ['SENT', 'SIMULATED', 'FAILED'], default: 'SIMULATED' }
}, { timestamps: true });

notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
