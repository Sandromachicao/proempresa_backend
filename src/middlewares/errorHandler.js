const logger = require('../utils/logger');
const { error } = require('../utils/response');

/**
 * Global error handler middleware
 * Must be registered as the last middleware in app.js
 */
const errorHandler = (err, req, res, next) => {
  logger.error(`${err.name}: ${err.message}`, { stack: err.stack, url: req.originalUrl, method: req.method });

  // Prisma unique constraint violation
  if (err.code === 'P2002') {
    const field = err.meta?.target?.[0] || 'campo';
    return res.status(409).json({
      success: false,
      message: `Ya existe un registro con ese ${field}.`,
    });
  }

  // Prisma record not found
  if (err.code === 'P2025') {
    return res.status(404).json({
      success: false,
      message: 'Registro no encontrado.',
    });
  }

  // Prisma foreign key constraint
  if (err.code === 'P2003') {
    return res.status(422).json({
      success: false,
      message: 'Referencia a un registro inexistente.',
    });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token invalido o expirado.',
    });
  }

  // Validation error
  if (err.name === 'ValidationError') {
    return res.status(422).json({
      success: false,
      message: err.message,
      errors: err.errors,
    });
  }

  const statusCode = err.statusCode || err.status || 500;
  const message =
    process.env.NODE_ENV === 'production' && statusCode === 500
      ? 'Error interno del servidor.'
      : err.message || 'Error interno del servidor.';

  return error(res, message, statusCode);
};

/**
 * 404 handler - register before errorHandler
 */
const notFoundHandler = (req, res) => {
  return res.status(404).json({
    success: false,
    message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
  });
};

module.exports = { errorHandler, notFoundHandler };
