const authService = require('../services/authService');
const { success, created, error, unauthorized } = require('../utils/response');
const { refreshToken: rtConfig } = require('../config/jwt');

/**
 * @swagger
 * /auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Registro de nuevo usuario CLIENTE
 *     security: []
 */
const register = async (req, res, next) => {
  try {
    const { email, password, nombre_completo, dni, telefono } = req.body;
    const result = await authService.register({ email, password, nombre_completo, dni, telefono });
    return created(res, result, 'Usuario registrado exitosamente.');
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Inicio de sesion
 *     security: []
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const ip = req.ip || req.connection?.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const result = await authService.login({ email, password, ip, userAgent });

    // Set refresh token as HttpOnly cookie
    res.cookie(rtConfig.cookieName, result.refreshToken, rtConfig.cookieOptions);

    return success(res, {
      accessToken: result.accessToken,
      user: result.user,
    }, 'Sesion iniciada exitosamente.');
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     tags: [Auth]
 *     summary: Renovar access token usando refresh token
 *     security: []
 */
const refresh = async (req, res, next) => {
  try {
    const oldRefreshToken = req.cookies?.[rtConfig.cookieName] || req.body?.refreshToken;
    if (!oldRefreshToken) {
      return unauthorized(res, 'Refresh token requerido.');
    }

    const result = await authService.refreshAccessToken(oldRefreshToken);
    res.cookie(rtConfig.cookieName, result.refreshToken, rtConfig.cookieOptions);

    return success(res, { accessToken: result.accessToken }, 'Token renovado exitosamente.');
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Cerrar sesion
 */
const logout = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.[rtConfig.cookieName];
    const ip = req.ip;
    await authService.logout(refreshToken, req.user?.id, ip);
    res.clearCookie(rtConfig.cookieName);
    return success(res, null, 'Sesion cerrada exitosamente.');
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /auth/change-password:
 *   put:
 *     tags: [Auth]
 *     summary: Cambiar contrasena
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const ip = req.ip;
    await authService.changePassword({ userId: req.user.id, currentPassword, newPassword, ip });
    res.clearCookie(rtConfig.cookieName);
    return success(res, null, 'Contrasena actualizada. Vuelva a iniciar sesion.');
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Obtener perfil del usuario autenticado
 */
const me = async (req, res) => {
  return success(res, req.user, 'Perfil obtenido.');
};

module.exports = { register, login, refresh, logout, changePassword, me };
