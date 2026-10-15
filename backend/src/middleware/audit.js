const AuditLog = require('../models/AuditLog');

const logAuditAction = async ({ req, actor, action, resourceType, resourceId, details }) => {
  try {
    const user = actor || req?.user;
    const ipAddress = req?.headers['x-forwarded-for'] || req?.socket?.remoteAddress || '127.0.0.1';

    await AuditLog.create({
      actorId: user?._id,
      actorRole: user?.role || 'SYSTEM',
      actorName: user?.name || 'Automated Service',
      action,
      resourceType,
      resourceId: resourceId?.toString(),
      details,
      ipAddress,
      timestamp: new Date()
    });
  } catch (err) {
    console.error('[AuditLog Error]: Failed to persist audit log entry', err);
  }
};

module.exports = { logAuditAction };
