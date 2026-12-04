const Notification = require('../models/Notification');
const { sendResponse, AppError, asyncHandler } = require('../utils/apiResponse');

exports.getNotifications = asyncHandler(async (req, res) => {
  const filter = { recipient: req.user._id };
  if (req.query.unreadOnly === 'true') filter.isRead = false;

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter)
      .populate('sender', 'name avatar role')
      .sort({ createdAt: -1 })
      .limit(50),
    Notification.countDocuments({ recipient: req.user._id, isRead: false }),
  ]);

  sendResponse(res, 200, {
    message: 'Notifications retrieved',
    data: { notifications, unreadCount },
  });
});

exports.markAsRead = asyncHandler(async (req, res, next) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id },
    { isRead: req.body.isRead !== undefined ? req.body.isRead : true },
    { new: true }
  );
  if (!notification) return next(new AppError('Notification not found', 404));
  sendResponse(res, 200, { message: 'Notification updated', data: notification });
});

exports.markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, isRead: false }, { isRead: true });
  sendResponse(res, 200, { message: 'All notifications marked as read' });
});

exports.deleteNotification = asyncHandler(async (req, res) => {
  await Notification.findOneAndDelete({ _id: req.params.id, recipient: req.user._id });
  sendResponse(res, 200, { message: 'Notification deleted' });
});
