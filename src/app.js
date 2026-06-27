require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const swaggerUi = require('swagger-ui-express');
const fs = require('fs');
const path = require('path');

const swaggerSpec = require('./config/swagger');
const { defaultLimiter } = require('./middlewares/rateLimiter');
const { errorHandler, notFoundHandler } = require('./middlewares/errorHandler');
const logger = require('./utils/logger');
const { initScheduler } = require('./modules/cronScheduler');

// Ensure logs directory exists
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });

const app = express();

// ============================================================
// SECURITY MIDDLEWARE
// ============================================================
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

app.use(cors({
  origin: process.env.ALLOWED_ORIGIN || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ============================================================
// GENERAL MIDDLEWARE
// ============================================================
app.use(compression());
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('combined', {
  stream: { write: (message) => logger.info(message.trim()) },
}));

// ============================================================
// RATE LIMITING (global)
// ============================================================
app.use('/api', defaultLimiter);

// ============================================================
// SWAGGER DOCS
// ============================================================
app.use('/api/v1/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { background-color: #1B4F72; }',
  customSiteTitle: 'Proempresa API Docs',
}));
app.get('/api/v1/docs.json', (req, res) => res.json(swaggerSpec));

// ============================================================
// HEALTH CHECK
// ============================================================
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    service: 'Proempresa Backend API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

// ============================================================
// API ROUTES v1
// ============================================================
const v1 = '/api/v1';

app.use(`${v1}/auth`, require('./routes/authRoutes'));
app.use(`${v1}/dashboard`, require('./routes/dashboardRoutes'));
app.use(`${v1}/clientes`, require('./routes/clienteRoutes'));
app.use(`${v1}/cuentas`, require('./routes/cuentaRoutes'));
app.use(`${v1}/creditos`, require('./routes/creditoRoutes'));
app.use(`${v1}/recuperaciones`, require('./routes/recuperacionRoutes'));
app.use(`${v1}/reportes`, require('./routes/reporteRoutes'));
app.use(`${v1}/notificaciones`, require('./routes/notificacionRoutes'));
app.use(`${v1}/admin`, require('./routes/adminRoutes'));

// ============================================================
// ERROR HANDLING
// ============================================================
app.use(notFoundHandler);
app.use(errorHandler);

// ============================================================
// START SERVER
// ============================================================
const PORT = process.env.PORT || 3001;

const server = app.listen(PORT, () => {
  logger.info(`🏦 Proempresa Backend API running on port ${PORT}`);
  logger.info(`📚 Swagger docs: http://localhost:${PORT}/api/v1/docs`);
  logger.info(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);

  // Initialize cron jobs
  initScheduler();
});

server.on('error', (err) => {
  logger.error('Server error:', err);
  process.exit(1);
});

module.exports = app;
