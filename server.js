require('dotenv').config();
const express = require('express');
const http = require('http');
const https = require('https');
const socketIo = require('socket.io');
const cors = require('cors');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const authRoutes = require('./src/routes/auth');
const reportsRoutes = require('./src/routes/reports');
const statusRoutes = require('./src/routes/status');
const { TEST_RESPONDERS } = require('./src/config/testResponders');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());

const OSRM_BASE_URL = process.env.OSRM_BASE_URL || 'http://localhost:5000';

// Proxy OSRM requests so frontend stays same-origin and avoids CORS issues.
app.use('/osrm', (req, res) => {
  try {
    const upstreamPath = req.originalUrl.replace(/^\/osrm/, '') || '/';
    const upstreamUrl = new URL(upstreamPath, OSRM_BASE_URL);
    const transport = upstreamUrl.protocol === 'https:' ? https : http;

    const proxyReq = transport.request(
      upstreamUrl,
      {
        method: req.method,
        headers: {
          ...req.headers,
          host: upstreamUrl.host
        }
      },
      (proxyRes) => {
        res.status(proxyRes.statusCode || 502);
        Object.entries(proxyRes.headers).forEach(([key, value]) => {
          if (typeof value !== 'undefined') {
            res.setHeader(key, value);
          }
        });
        proxyRes.pipe(res);
      }
    );

    proxyReq.on('error', (error) => {
      console.error('OSRM proxy error:', error.message);
      if (!res.headersSent) {
        res.status(502).json({ message: 'Routing service unavailable' });
      }
    });

    if (req.method === 'GET' || req.method === 'HEAD') {
      proxyReq.end();
      return;
    }

    req.pipe(proxyReq);
  } catch (error) {
    console.error('OSRM proxy request failed:', error.message);
    res.status(500).json({ message: 'Failed to process routing request' });
  }
});

app.use(express.static('public'));

// Database connection
let db;

async function ensureTestResponderAccounts(connection) {
  for (const responder of TEST_RESPONDERS) {
    const hashedPassword = await bcrypt.hash(responder.password, 10);
    await connection.execute(
      `INSERT INTO users (name, email, phone, password, role, location_lat, location_lng)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         phone = VALUES(phone),
         role = VALUES(role),
         location_lat = VALUES(location_lat),
         location_lng = VALUES(location_lng)`,
      [
        responder.name,
        responder.email,
        responder.phone,
        hashedPassword,
        responder.role,
        responder.location_lat,
        responder.location_lng
      ]
    );
  }
}

(async () => {
  try {
    db = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'smart_accident_reporting',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 0
    });
    const connection = await db.getConnection();
    await connection.ping();
    connection.release();
    console.log('Connected to MySQL database');
    await ensureTestResponderAccounts(db);
    console.log('Test responder accounts ensured');

    // Make db available in routes
    app.use((req, res, next) => {
      req.db = db;
      next();
    });

    // Routes
    app.use('/api/auth', authRoutes);
    app.use('/api/reports', reportsRoutes);
    app.use('/api/status', statusRoutes);

    // Socket.IO for real-time updates
    io.on('connection', (socket) => {
      console.log('User connected:', socket.id);

      const handshakeToken =
        socket.handshake?.auth?.token ||
        socket.handshake?.query?.token;

      if (handshakeToken) {
        jwt.verify(handshakeToken, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
          if (err) {
            return;
          }
          const userId = user?.id;
          if (!userId) return;
          socket.join(userId.toString());
        });
      }

      socket.on('join', (userId, ack) => {
        socket.join(userId);
        if (typeof ack === 'function') {
          ack({ ok: true, userId });
        }
      });

      socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
      });
    });

    // Global io instance
    global.io = io;

    const PORT = process.env.PORT || 3000;
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

  } catch (err) {
    console.error('Database connection failed:', err);
    process.exit(1);
  }
})();
