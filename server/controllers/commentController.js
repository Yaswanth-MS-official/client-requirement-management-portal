const Comment = require('../models/Comment');
const { sendResponse, AppError, asyncHandler } = require('../utils/apiResponse');

exports.getComments = asyncHandler(async (req, res) => {
  const { entityType, entityId } = req.query;
  const filter = {};
  if (entityType) filter.entityType = entityType;
  if (entityId) filter.entityId = entityId;

  const comments = await Comment.find(filter)
    .populate('author', 'name email avatar role')
    .sort({ createdAt: 1 });

  sendResponse(res, 200, { message: 'Comments retrieved', data: comments });
});

exports.createComment = asyncHandler(async (req, res) => {
  const { entityType, entityId, content } = req.body;
  const comment = await Comment.create({
    entityType,
    entityId,
    author: req.user._id,
    content,
  });

  const populated = await Comment.findById(comment._id).populate('author', 'name email avatar role');
  sendResponse(res, 201, { message: 'Comment added', data: populated });
});

exports.deleteComment = asyncHandler(async (req, res, next) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) return next(new AppError('Comment not found', 404));
  if (comment.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return next(new AppError('Not authorized to delete this comment', 403));
  }
  await comment.deleteOne();
  sendResponse(res, 200, { message: 'Comment deleted' });
});
