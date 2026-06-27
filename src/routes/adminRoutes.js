const express = require('express');
const router = express.Router();
const authService = require('../services/authService');
const authRepository = require('../repositories/authRepository');
const prisma = require('../config/database');
const authenticate = require('../middlewares/authenticate');
const { authorize } = require('../middlewares/authorize');
const { success, paginated, notFound } = require('../utils/response');
const { buildPaginationMeta, getPagination } = require('../utils/helpers');

// Get all users (paginated)
router.get('/usuarios', authenticate, authorize('ADMINISTRADOR'), async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const { skip, take } = getPagination(page, limit);
    const [data, total] = await prisma.$transaction([
      prisma.usuarios.findMany({
        skip, take,
        select: { id: true, email: true, nombre_completo: true, dni: true, activo: true, bloqueado: true, ultimo_login: true, created_at: true, usuarios_roles: { include: { roles: true } } },
        orderBy: { created_at: 'desc' },
      }),
      prisma.usuarios.count(),
    ]);
    return paginated(res, data, buildPaginationMeta(total, page, limit));
  } catch (err) { next(err); }
});

// Assign role
router.put('/usuarios/:id/roles/asignar', authenticate, authorize('ADMINISTRADOR'), async (req, res, next) => {
  try {
    const { rol } = req.body;
    await authService.assignRole(req.params.id, rol, req.user.id);
    return success(res, null, `Rol ${rol} asignado.`);
  } catch (err) { next(err); }
});

// Remove role
router.put('/usuarios/:id/roles/revocar', authenticate, authorize('ADMINISTRADOR'), async (req, res, next) => {
  try {
    const { rol } = req.body;
    await authService.removeRole(req.params.id, rol, req.user.id);
    return success(res, null, `Rol ${rol} revocado.`);
  } catch (err) { next(err); }
});

// Get all roles
router.get('/roles', authenticate, authorize('ADMINISTRADOR'), async (req, res, next) => {
  try {
    const roles = await authRepository.findAllRoles();
    return success(res, roles);
  } catch (err) { next(err); }
});

// Get audit log
router.get('/auditoria', authenticate, authorize('ADMINISTRADOR'), async (req, res, next) => {
  try {
    const { usuario_id, desde, hasta, page = 1, limit = 20 } = req.query;
    const { skip, take } = getPagination(page, limit);
    const where = {};
    if (usuario_id) where.usuario_id = usuario_id;
    if (desde || hasta) {
      where.created_at = {};
      if (desde) where.created_at.gte = new Date(desde);
      if (hasta) { const h = new Date(hasta); h.setHours(23,59,59,999); where.created_at.lte = h; }
    }

    const [data, total] = await prisma.$transaction([
      prisma.auditoria.findMany({ where, skip, take, orderBy: { created_at: 'desc' } }),
      prisma.auditoria.count({ where }),
    ]);
    return paginated(res, data, buildPaginationMeta(total, page, limit));
  } catch (err) { next(err); }
});

// Get all products
router.get('/productos', authenticate, async (req, res, next) => {
  try {
    const productos = await prisma.productos.findMany({ where: { activo: true } });
    return success(res, productos);
  } catch (err) { next(err); }
});

module.exports = router;
