const express = require('express');
const router = express.Router();
const { register, login, refresh, logout, changePassword, me } = require('../controllers/authController');
const authenticate = require('../middlewares/authenticate');
const { authLimiter } = require('../middlewares/rateLimiter');
const { body } = require('express-validator');
const { validateRequest } = require('../validators/validateRequest');

/**
 * @swagger
 * /auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Registrar nuevo usuario CLIENTE
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password, nombre_completo, dni]
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string, minLength: 8 }
 *               nombre_completo: { type: string }
 *               dni: { type: string, pattern: '^\d{8}$' }
 *               telefono: { type: string }
 *     responses:
 *       201: { description: Usuario creado }
 *       409: { description: Email o DNI ya registrado }
 */
router.post('/register',
  authLimiter,
  [
    body('email').isEmail().normalizeEmail({ gmail_remove_dots: false }),
    body('password').isLength({ min: 8 }).withMessage('La contrasena debe tener al menos 8 caracteres.'),
    body('nombre_completo').notEmpty().trim(),
    body('dni').matches(/^\d{8}$/).withMessage('DNI debe tener 8 digitos numericos.'),
    body('telefono').optional().isMobilePhone(),
    validateRequest,
  ],
  register
);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Iniciar sesion
 *     security: []
 */
router.post('/login',
  authLimiter,
  [
    body('email').isEmail().normalizeEmail({ gmail_remove_dots: false }),
    body('password').notEmpty(),
    validateRequest,
  ],
  login
);

router.post('/refresh', refresh);
router.post('/logout', authenticate, logout);
router.put('/change-password', authenticate, [
  body('currentPassword').notEmpty(),
  body('newPassword').isLength({ min: 8 }),
  validateRequest,
], changePassword);
router.get('/me', authenticate, me);

module.exports = router;
