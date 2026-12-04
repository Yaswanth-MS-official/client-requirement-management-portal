const http = require('http');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const { Server } = require('socket.io');

const env = require('./config/env');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const { apiLimiter } = require('./middleware/rateLimiter');
const { initSocket } = require('./sockets/socketHandler');
const { setSocketIO } = require('./services/notificationService');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const clientRoutes = require('./routes/clientRoutes');
const departmentRoutes = require('./routes/departmentRoutes');
const projectRoutes = require('./routes/projectRoutes');
const requirementRoutes = require('./routes/requirementRoutes');
const taskRoutes = require('./routes/taskRoutes');
const teamRoutes = require('./routes/teamRoutes');
const milestoneRoutes = require('./routes/milestoneRoutes');
const commentRoutes = require('./routes/commentRoutes');
const messageRoutes = require('./routes/messageRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const documentRoutes = require('./routes/documentRoutes');
const reportRoutes = require('./routes/reportRoutes');
const activityLogRoutes = require('./routes/activityLogRoutes');
const settingRoutes = require('./routes/settingRoutes');

const createApp = () => {
  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(cookieParser());
  if (env.nodeEnv === 'development') {
    app.use(morgan('dev'));
  }

  app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
  app.use('/api', apiLimiter);

  app.get('/api/health', (req, res) => {
    res.json({ success: true, message: 'ReqFlow API is healthy', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/clients', clientRoutes);
  app.use('/api/departments', departmentRoutes);
  app.use('/api/projects', projectRoutes);
  app.use('/api/requirements', requirementRoutes);
  app.use('/api/tasks', taskRoutes);
  app.use('/api/teams', teamRoutes);
  app.use('/api/milestones', milestoneRoutes);
  app.use('/api/comments', commentRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/documents', documentRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/activity-logs', activityLogRoutes);
  app.use('/api/settings', settingRoutes);

  app.use((req, res) => {
    res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
  });

  app.use(errorHandler);
  return app;
};

if (require.main === module) {
  const app = createApp();
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: env.clientUrl, credentials: true },
  });

  app.set('io', io);
  setSocketIO(io);
  initSocket(io);

  connectDB()
    .then(() => {
      server.listen(env.port, () => {
        console.log(`ReqFlow Server running in ${env.nodeEnv} mode on http://localhost:${env.port}`);
      });
    })
    .catch((err) => {
      console.error('Failed to connect to MongoDB:', err.message);
      process.exit(1);
    });
}

module.exports = { createApp };
