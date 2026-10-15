const Notification = require('../models/Notification');
let ioInstance = null;

const setSocketIO = (io) => {
  ioInstance = io;
};

const sendNotification = async ({
  userId,
  type,
  title,
  message,
  titleHi,
  messageHi,
  titlePa,
  messagePa,
  link
}) => {
  try {
    const notification = await Notification.create({
      userId,
      type,
      title,
      message,
      titleHi: titleHi || title,
      messageHi: messageHi || message,
      titlePa: titlePa || title,
      messagePa: messagePa || message,
      link,
      smsStatus: 'SENT'
    });

    // Real-time socket push to user's personal room
    if (ioInstance) {
      ioInstance.to(`user:${userId}`).emit('notification', notification);
    }

    return notification;
  } catch (error) {
    console.error('[NotificationService Error]:', error.message);
  }
};

module.exports = {
  setSocketIO,
  sendNotification
};
