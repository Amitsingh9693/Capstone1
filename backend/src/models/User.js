const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, unique: true, trim: true },
  email: { type: String, trim: true, lowercase: true },
  password: { type: String, required: true },
  role: { 
    type: String, 
    enum: ['FARMER', 'OFFICER', 'ADMIN'], 
    default: 'FARMER' 
  },
  preferredLanguage: { 
    type: String, 
    enum: ['en', 'hi', 'pa'], 
    default: 'en' 
  },
  isActive: { type: Boolean, default: true },
  assignedCentreId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'ProcurementCentre' 
  }
}, { timestamps: true });

userSchema.index({ phone: 1 });
userSchema.index({ role: 1 });

module.exports = mongoose.model('User', userSchema);
