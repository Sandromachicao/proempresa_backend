const prisma = require('../config/database');
const logger = require('../utils/logger');

/**
 * Audit Logger Middleware
 * Records sensitive operations asynchronously after controller response.
 */

/**
 * Direct audit log function for use in services
 * @param {object} params
 */
const audit = async ({ usuario_id, accion, entidad, entidad_id, resultado, detalle, ip, user_agent }) => {
  try {
    await prisma.auditoria.create({
      data: {
        usuario_id: usuario_id || null,
        accion,
        entidad: entidad || null,
        entidad_id: entidad_id ? String(entidad_id) : null,
        resultado: resultado || 'EXITO',
        detalle: detalle || null,
        ip: ip || null,
        user_agent: user_agent || null,
        created_at: new Date(),
      },
    });
  } catch (err) {
    logger.error('Audit log failed:', err.message);
  }
};

/**
 * Express middleware that wraps res.json to capture and log after response
 * @param {string} accion - Action name
 * @param {string} entidad - Entity type
 */
const auditMiddleware = (accion, entidad) => {
  return (req, res, next) => {
    const originalJson = res.json.bind(res);

    res.json = async (data) => {
      // Log asynchronously - don't block response
      const resultado = res.statusCode < 400 ? 'EXITO' : 'FALLO';
      const entidad_id = req.params?.id || data?.data?.id || null;

      audit({
        usuario_id: req.user?.id || null,
        accion,
        entidad,
        entidad_id,
        resultado,
        detalle: `${req.method} ${req.originalUrl} - Status: ${res.statusCode}`,
        ip: req.ip || req.connection?.remoteAddress,
        user_agent: req.headers?.['user-agent'],
      }).catch((err) => logger.error('Async audit error:', err));

      return originalJson(data);
    };

    next();
  };
};

module.exports = { audit, auditMiddleware };
