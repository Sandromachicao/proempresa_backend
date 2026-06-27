const { forbidden } = require('../utils/response');

/**
 * authorize middleware factory
 * @param {...string} allowedRoles - One or more allowed roles
 * @returns {Function} Express middleware
 *
 * Usage: router.get('/admin/usuarios', authenticate, authorize('ADMINISTRADOR', 'GERENCIA'), handler)
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return forbidden(res, 'No autenticado.');
    }

    const hasRole = req.user.roles.some((role) => allowedRoles.includes(role));
    if (!hasRole) {
      return forbidden(
        res,
        `Acceso denegado. Se requiere uno de los roles: ${allowedRoles.join(', ')}.`
      );
    }

    next();
  };
};

/**
 * authorizePermission middleware factory
 * @param {string} permission - Permission code required
 */
const authorizePermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      return forbidden(res, 'No autenticado.');
    }

    if (!req.user.permissions.includes(permission)) {
      return forbidden(res, `Acceso denegado. Permiso requerido: ${permission}.`);
    }

    next();
  };
};

module.exports = { authorize, authorizePermission };
