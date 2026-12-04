const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendEmail } = require('../utils/emailService');

let ioInstance = null;

const setSocketIO = (io) => {
  ioInstance = io;
};

const createNotification = async ({
  recipientId,
  senderId = null,
  type = 'system',
  title,
  message,
  link = '',
  sendEmailAlert = false,
}) => {
  if (!recipientId) return null;
  try {
    const notification = await Notification.create({
      recipient: recipientId,
      sender: senderId,
      type,
      title,
      message,
      link,
    });

    const populated = await Notification.findById(notification._id).populate('sender', 'name avatar role');

    if (ioInstance) {
      ioInstance.to(`user:${recipientId.toString()}`).emit('notification:new', populated);
    }

    if (sendEmailAlert) {
      const user = await User.findById(recipientId).select('email name');
      if (user && user.email) {
        await sendEmail({
          to: user.email,
          subject: `[ReqFlow] ${title}`,
          text: message,
          html: `<div style="font-family:sans-serif;padding:16px"><h2>${title}</h2><p>${message}</p></div>`,
        });
      }
    }

    return populated;
  } catch (err) {
    console.error('Notification error:', err.message);
    return null;
  }
};

const notifyMany = async (recipientIds, payload) => {
  const uniqueIds = [...new Set(recipientIds.filter(Boolean).map((id) => id.toString()))];
  return Promise.all(uniqueIds.map((recipientId) => createNotification({ ...payload, recipientId })));
};

module.exports = { setSocketIO, createNotification, notifyMany };
