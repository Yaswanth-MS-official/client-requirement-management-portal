const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const PasswordResetToken = require('../models/PasswordResetToken');
const env = require('../config/env');
const { sendResponse, AppError, asyncHandler } = require('../utils/apiResponse');
const { logActivity } = require('../utils/auditLogger');
const { sendEmail } = require('../utils/emailService');
const { processUploadedFile } = require('../middleware/upload');

const signToken = (user) =>
  jwt.sign(
    { id: user._id, role: user.role, tokenVersion: user.tokenVersion },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

const sanitizeUser = (user) => {
  const obj = user.toObject ? user.toObject() : { ...user };
  delete obj.password;
  return obj;
};

exports.login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() })
    .select('+password')
    .populate('department', 'name')
    .populate('clientProfile', 'companyName status');

  if (!user || !(await user.comparePassword(password))) {
    return next(new AppError('Invalid email or password', 401));
  }

  if (!user.isActive) {
    return next(new AppError('Your account has been deactivated. Please contact an administrator.', 403));
  }

  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signToken(user);

  await logActivity({
    userId: user._id,
    action: 'User Logged In',
    entityType: 'Auth',
    entityId: user._id,
    details: `${user.name} (${user.role}) logged in`,
    ipAddress: req.ip,
  });

  sendResponse(res, 200, {
    message: 'Login successful',
    data: { token, user: sanitizeUser(user) },
  });
});

exports.logout = asyncHandler(async (req, res) => {
  await logActivity({
    userId: req.user._id,
    action: 'User Logged Out',
    entityType: 'Auth',
    entityId: req.user._id,
    details: `${req.user.name} logged out`,
    ipAddress: req.ip,
  });

  sendResponse(res, 200, { message: 'Logged out successfully' });
});

exports.getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate('department', 'name')
    .populate('clientProfile', 'companyName contactPerson status');
  sendResponse(res, 200, { message: 'Profile fetched', data: user });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, jobTitle, availability } = req.body;
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (phone !== undefined) updates.phone = phone;
  if (jobTitle !== undefined) updates.jobTitle = jobTitle;
  if (availability !== undefined) updates.availability = availability;

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  })
    .populate('department', 'name')
    .populate('clientProfile', 'companyName status');

  await logActivity({
    userId: req.user._id,
    action: 'Updated Profile',
    entityType: 'User',
    entityId: req.user._id,
    details: `${user.name} updated their profile`,
    ipAddress: req.ip,
  });

  sendResponse(res, 200, { message: 'Profile updated successfully', data: user });
});

exports.uploadAvatar = asyncHandler(async (req, res, next) => {
  if (!req.file) {
    return next(new AppError('Please select an image file to upload', 400));
  }
  const uploaded = await processUploadedFile(req.file);
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { avatar: uploaded.url },
    { new: true }
  )
    .populate('department', 'name')
    .populate('clientProfile', 'companyName status');

  sendResponse(res, 200, { message: 'Profile image updated', data: user });
});

exports.changePassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (!(await user.comparePassword(currentPassword))) {
    return next(new AppError('Current password is incorrect', 400));
  }

  user.password = newPassword;
  user.tokenVersion += 1;
  await user.save();

  const token = signToken(user);

  await logActivity({
    userId: user._id,
    action: 'Changed Password',
    entityType: 'Auth',
    entityId: user._id,
    details: `${user.name} changed password`,
    ipAddress: req.ip,
  });

  sendResponse(res, 200, {
    message: 'Password changed successfully',
    data: { token },
  });
});

exports.forgotPassword = asyncHandler(async (req, res, next) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() });

  if (!user) {
    return sendResponse(res, 200, {
      message: 'If an account with that email exists, a password reset link has been sent.',
    });
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  await PasswordResetToken.deleteMany({ user: user._id });
  await PasswordResetToken.create({
    user: user._id,
    tokenHash,
    expiresAt: new Date(Date.now() + 30 * 60 * 1000),
  });

  const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Password Reset Request — ReqFlow Portal',
    text: `Reset your password using this link: ${resetUrl} (expires in 30 minutes)`,
    html: `<p>Hello ${user.name},</p><p>Click <a href="${resetUrl}">here</a> to reset your password. This link expires in 30 minutes.</p>`,
  });

  sendResponse(res, 200, {
    message: 'If an account with that email exists, a password reset link has been sent.',
    data: env.nodeEnv === 'development' ? { devResetToken: rawToken, resetUrl } : null,
  });
});

exports.resetPassword = asyncHandler(async (req, res, next) => {
  const { token, password } = req.body;
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

  const resetRecord = await PasswordResetToken.findOne({
    tokenHash,
    used: false,
    expiresAt: { $gt: new Date() },
  });

  if (!resetRecord) {
    return next(new AppError('Invalid or expired password reset token', 400));
  }

  const user = await User.findById(resetRecord.user).select('+password');
  if (!user) {
    return next(new AppError('User no longer exists', 404));
  }

  user.password = password;
  user.tokenVersion += 1;
  await user.save();

  resetRecord.used = true;
  await resetRecord.save();

  await logActivity({
    userId: user._id,
    action: 'Password Reset',
    entityType: 'Auth',
    entityId: user._id,
    details: `${user.name} reset their password`,
    ipAddress: req.ip,
  });

  sendResponse(res, 200, { message: 'Password has been reset successfully. You can now log in.' });
});
