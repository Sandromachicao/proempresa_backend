const prisma = require('../config/database');
const { getPagination } = require('../utils/helpers');

class MovimientoRepository {
  async create(data, tx = prisma) {
    return tx.movimientos.create({ data });
  }

  async findByCuentaId(cuentaId, { desde, hasta, page = 1, limit = 20 }) {
    const { skip, take } = getPagination(page, limit);
    const where = { cuenta_id: cuentaId };

    if (desde || hasta) {
      where.created_at = {};
      if (desde) where.created_at.gte = new Date(desde);
      if (hasta) {
        const h = new Date(hasta);
        h.setHours(23, 59, 59, 999);
        where.created_at.lte = h;
      }
    }

    const [data, total] = await prisma.$transaction([
      prisma.movimientos.findMany({ where, skip, take, orderBy: { created_at: 'desc' } }),
      prisma.movimientos.count({ where }),
    ]);

    return { data, total };
  }

  async findRecentByClienteId(clienteId, limit = 10) {
    const cuentas = await prisma.cuentas.findMany({
      where: { cliente_id: clienteId },
      select: { id: true },
    });
    const cuentaIds = cuentas.map((c) => c.id);

    return prisma.movimientos.findMany({
      where: { cuenta_id: { in: cuentaIds } },
      take: limit,
      orderBy: { created_at: 'desc' },
      include: { cuentas: { select: { numero_cuenta: true } } },
    });
  }

  async findForEstadoCuenta(cuentaId, desde, hasta) {
    return prisma.movimientos.findMany({
      where: {
        cuenta_id: cuentaId,
        created_at: {
          gte: new Date(desde),
          lte: (() => { const d = new Date(hasta); d.setHours(23,59,59,999); return d; })(),
        },
      },
      orderBy: { created_at: 'asc' },
    });
  }
}

module.exports = new MovimientoRepository();
