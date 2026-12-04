const Message = require('../models/Message');
const Project = require('../models/Project');
const { sendResponse, AppError, asyncHandler } = require('../utils/apiResponse');
const { assertProjectAccess, buildProjectScopeFilter } = require('../utils/ownership');
const { processUploadedFile } = require('../middleware/upload');
const { createNotification } = require('../services/notificationService');

exports.getThreads = asyncHandler(async (req, res) => {
  const scopeFilter = buildProjectScopeFilter(req.user);
  const projects = await Project.find({ ...scopeFilter, isArchived: false })
    .populate('client', 'companyName')
    .populate('manager', 'name avatar')
    .select('name code client manager teamMembers')
    .sort({ updatedAt: -1 });

  const threads = await Promise.all(
    projects.map(async (proj) => {
      const lastMessage = await Message.findOne({ project: proj._id })
        .populate('sender', 'name role')
        .sort({ createdAt: -1 });
      const unreadCount = await Message.countDocuments({
        project: proj._id,
        sender: { $ne: req.user._id },
        readBy: { $ne: req.user._id },
      });
      return { project: proj, lastMessage, unreadCount };
    })
  );

  sendResponse(res, 200, { message: 'Threads retrieved', data: threads });
});

exports.getMessages = asyncHandler(async (req, res, next) => {
  const { projectId } = req.params;
  await assertProjectAccess(projectId, req.user);

  const messages = await Message.find({ project: projectId })
    .populate('sender', 'name email avatar role')
    .sort({ createdAt: 1 })
    .limit(200);

  await Message.updateMany(
    { project: projectId, readBy: { $ne: req.user._id } },
    { $addToSet: { readBy: req.user._id } }
  );

  sendResponse(res, 200, { message: 'Messages retrieved', data: messages });
});

exports.sendMessage = asyncHandler(async (req, res, next) => {
  const { projectId, content } = req.body;
  const project = await assertProjectAccess(projectId, req.user);

  const attachments = [];
  if (req.files && req.files.length > 0) {
    for (const file of req.files) {
      const uploaded = await processUploadedFile(file);
      if (uploaded) attachments.push(uploaded);
    }
  }

  if (!content?.trim() && attachments.length === 0) {
    return next(new AppError('Message content or attachment is required', 400));
  }

  const message = await Message.create({
    project: project._id,
    sender: req.user._id,
    content: content || '',
    attachments,
    readBy: [req.user._id],
  });

  const populated = await Message.findById(message._id).populate('sender', 'name email avatar role');

  const io = req.app.get('io');
  if (io) {
    io.to(`project:${project._id.toString()}`).emit('message:new', populated);
  }

  if (project.manager && project.manager.toString() !== req.user._id.toString()) {
    await createNotification({
      recipientId: project.manager,
      senderId: req.user._id,
      type: 'message_received',
      title: `New message in ${project.name}`,
      message: `${req.user.name}: ${(content || 'Sent an attachment').slice(0, 80)}`,
      link: `/messages?project=${project._id}`,
    });
  }

  sendResponse(res, 201, { message: 'Message sent', data: populated });
});
