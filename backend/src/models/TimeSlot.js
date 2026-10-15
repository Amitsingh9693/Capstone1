const mongoose = require('mongoose');

const timeSlotSchema = new mongoose.Schema({
  centreId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'ProcurementCentre', 
    required: true 
  },
  cropId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Crop', 
    required: true 
  },
  date: { type: Date, required: true },
  startTime: { type: String, required: true }, // e.g. "09:00 AM"
  endTime: { type: String, required: true },   // e.g. "11:00 AM"
  startAt: { type: Date, required: true },
  endAt: { type: Date, required: true },
  capacity: { type: Number, required: true, min: 1 },
  bookedCount: { type: Number, default: 0, min: 0 },
  status: { 
    type: String, 
    enum: ['DRAFT', 'OPEN', 'FULL', 'CLOSED'], 
    default: 'OPEN' 
  },
  scheduleVersion: { type: Number, default: 1 }
}, { timestamps: true });

timeSlotSchema.index({ centreId: 1, date: 1, cropId: 1, status: 1 });
timeSlotSchema.index({ centreId: 1, startAt: 1, status: 1 });

module.exports = mongoose.model('TimeSlot', timeSlotSchema);
