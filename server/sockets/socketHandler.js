const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');

const initSocket = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];
      if (!token) {
        return next(new Error('Authentication error: no token'));
      }
      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(decoded.id).select('_id name role isActive');
      if (!user || !user.isActive) {
        return next(new Error('Authentication error: invalid user'));
      }
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    socket.join(`user:${userId}`);

    socket.on('project:join', (projectId) => {
      if (projectId) socket.join(`project:${projectId}`);
    });

    socket.on('project:leave', (projectId) => {
      if (projectId) socket.leave(`project:${projectId}`);
    });

    socket.on('typing', ({ projectId, recipientId, isTyping }) => {
      const payload = { userId, userName: socket.user.name, isTyping };
      if (projectId) {
        socket.to(`project:${projectId}`).emit('typing:update', payload);
      } else if (recipientId) {
        socket.to(`user:${recipientId}`).emit('typing:update', payload);
      }
    });

    socket.on('disconnect', () => {});
  });
};

module.exports = { initSocket };
