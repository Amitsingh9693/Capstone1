require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const connectDB = require('./config/db');
const { ensureSeeded } = require('./config/seed');
const { setSocketIO } = require('./services/notificationService');
const { setQueueSocketIO } = require('./services/queueService');

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

// Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_ORIGIN || '*',
    methods: ['GET', 'POST']
  }
});

// Bind socket to services
setSocketIO(io);
setQueueSocketIO(io);

// Handle Socket connections
io.on('connection', (socket) => {
  // Join private user room for targeted notifications
  socket.on('join_user', (userId) => {
    if (userId) {
      socket.join(`user:${userId}`);
      console.log(`[Socket] Client joined user room: user:${userId}`);
    }
  });

  // Join centre live queue room
  socket.on('join_centre', (centreId) => {
    if (centreId) {
      socket.join(`centre:${centreId}`);
      console.log(`[Socket] Client joined centre room: centre:${centreId}`);
    }
  });

  socket.on('leave_centre', (centreId) => {
    if (centreId) {
      socket.leave(`centre:${centreId}`);
    }
  });

  socket.on('disconnect', () => {
    // Client disconnected
  });
});

// Start Server after connecting to MongoDB
connectDB().then(async () => {
  await ensureSeeded();
  server.listen(PORT, () => {
    console.log(`[Server] Farmer Procurement API Server running on http://localhost:${PORT}`);
    console.log(`[Server] Live Socket.IO ready for real-time queue streaming.`);
  });
});
