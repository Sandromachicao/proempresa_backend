const jwt = require('jsonwebtoken');
const { jwt: jwtConfig } = require('../config/jwt');
const prisma = require('../config/database');
const { unauthorized } = require('../utils/response');
const logger = require('../utils/logger');

/**
 * authenticate middleware
 * Verifies the JWT access token from Authorization header.
 * Attaches decoded user payload to req.user.
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorized(res, 'Token de acceso requerido.');
    }

    const token = authHeader.split(' ')[1];
    let decoded;

    try {
      decoded = jwt.verify(token, jwtConfig.secret);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return unauthorized(res, 'El token de acceso ha expirado.');
      }
      return unauthorized(res, 'Token invalido.');
    }

    // Verify user still exists and is active
    const user = await prisma.usuarios.findUnique({
      where: { id: decoded.id },
      include: {
        usuarios_roles: {
          include: {
            roles: {
              include: {
                roles_permisos: {
                  include: { permisos: true },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      return unauthorized(res, 'Usuario no encontrado.');
    }

    if (!user.activo) {
      return unauthorized(res, 'Cuenta suspendida. Contacte al administrador.');
    }

    // Build roles and permissions arrays
    const roles = user.usuarios_roles.map((ur) => ur.roles.nombre);
    const permissions = [];
    user.usuarios_roles.forEach((ur) => {
      ur.roles.roles_permisos.forEach((rp) => {
        if (!permissions.includes(rp.permisos.codigo)) {
          permissions.push(rp.permisos.codigo);
        }
      });
    });

    req.user = {
      id: user.id,
      email: user.email,
      nombre: user.nombre_completo,
      roles,
      permissions,
      cliente_id: user.cliente_id,
    };

    next();
  } catch (err) {
    logger.error('authenticate middleware error:', err);
    return unauthorized(res, 'Error de autenticacion.');
  }
};

module.exports = authenticate;
