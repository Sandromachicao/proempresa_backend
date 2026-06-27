const prisma = require('../config/database');
const { getPagination } = require('../utils/helpers');

class NotificacionService {
  async crear({ usuarioId, tipo, titulo, mensaje, datos_extra }) {
    try {
      return await prisma.notificaciones.create({
        data: { usuario_id: usuarioId, tipo, titulo, mensaje, datos_extra: datos_extra || null },
      });
    } catch (err) {
      // Non-critical - don't fail main operation
      console.error('Error creating notification:', err.message);
    }
  }

  async getByUsuario(usuarioId, { soloNoLeidas = false, page = 1, limit = 20 }) {
    const { skip, take } = getPagination(page, limit);
    const where = { usuario_id: usuarioId };
    if (soloNoLeidas) where.leida = false;

    const [data, total] = await prisma.$transaction([
      prisma.notificaciones.findMany({ where, skip, take, orderBy: { created_at: 'desc' } }),
      prisma.notificaciones.count({ where }),
    ]);

    return { data, total };
  }

  async marcarLeida(id, usuarioId) {
    return prisma.notificaciones.updateMany({
      where: { id, usuario_id: usuarioId },
      data: { leida: true },
    });
  }

  async marcarTodasLeidas(usuarioId) {
    return prisma.notificaciones.updateMany({
      where: { usuario_id: usuarioId, leida: false },
      data: { leida: true },
    });
  }

  async countNoLeidas(usuarioId) {
    return prisma.notificaciones.count({ where: { usuario_id: usuarioId, leida: false } });
  }
}

module.exports = new NotificacionService();
