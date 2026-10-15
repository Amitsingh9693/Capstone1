const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  actorId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  },
  actorRole: { type: String, default: 'SYSTEM' },
  actorName: { type: String, default: 'System' },
  action: { type: String, required: true },
  resourceType: { type: String, required: true },
  resourceId: { type: String },
  details: { type: Object },
  ipAddress: { type: String, default: '127.0.0.1' },
  timestamp: { type: Date, default: Date.now }
});

auditLogSchema.index({ timestamp: -1 });
auditLogSchema.index({ resourceType: 1, resourceId: 1 });
auditLogSchema.index({ actorId: 1, timestamp: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
