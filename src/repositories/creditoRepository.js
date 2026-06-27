const prisma = require('../config/database');
const { getPagination } = require('../utils/helpers');

class CreditoRepository {
  // -------- SOLICITUDES --------
  async createSolicitud(data) {
    return prisma.solicitudes_credito.create({ data, include: { productos: true, clientes: true } });
  }

  async findSolicitudById(id) {
    return prisma.solicitudes_credito.findUnique({
      where: { id },
      include: {
        clientes: true,
        productos: true,
        evaluaciones_credito: { orderBy: { created_at: 'desc' }, take: 1 },
        comite_credito: true,
        creditos: true,
      },
    });
  }

  async findSolicitudesByClienteId(clienteId) {
    return prisma.solicitudes_credito.findMany({
      where: { cliente_id: clienteId },
      include: { productos: true },
      orderBy: { created_at: 'desc' },
    });
  }

  async findSolicitudesByRuta(rutaAprobacion, estado = 'PENDIENTE') {
    return prisma.solicitudes_credito.findMany({
      where: { ruta_aprobacion: rutaAprobacion, estado },
      include: {
        clientes: true,
        productos: true,
        evaluaciones_credito: { orderBy: { created_at: 'desc' }, take: 1 },
      },
      orderBy: { created_at: 'asc' },
    });
  }

  async findAllSolicitudes({ estado, page = 1, limit = 20 }) {
    const { skip, take } = getPagination(page, limit);
    const where = estado ? { estado } : {};
    const [data, total] = await prisma.$transaction([
      prisma.solicitudes_credito.findMany({
        where,
        skip,
        take,
        include: { clientes: { select: { nombres: true, apellidos: true, dni: true } }, productos: true },
        orderBy: { created_at: 'desc' },
      }),
      prisma.solicitudes_credito.count({ where }),
    ]);
    return { data, total };
  }

  async updateSolicitud(id, data) {
    return prisma.solicitudes_credito.update({ where: { id }, data });
  }

  async hasPendingSolicitud(clienteId) {
    const count = await prisma.solicitudes_credito.count({
      where: { cliente_id: clienteId, estado: { in: ['PENDIENTE', 'EN_REVISION'] } },
    });
    return count > 0;
  }

  // -------- EVALUACIONES --------
  async createEvaluacion(data) {
    return prisma.evaluaciones_credito.create({ data });
  }

  // -------- COMITE --------
  async createComite(data) {
    return prisma.comite_credito.create({ data });
  }

  async findComiteBySolicitudId(solicitudId) {
    return prisma.comite_credito.findMany({
      where: { solicitud_id: solicitudId },
      orderBy: { created_at: 'desc' },
    });
  }

  // -------- CREDITOS --------
  async createCredito(data, tx = prisma) {
    return tx.creditos.create({ data });
  }

  async findCreditoById(id) {
    return prisma.creditos.findUnique({
      where: { id },
      include: {
        clientes: true,
        productos: true,
        cronogramas: { include: { cuotas: { orderBy: { numero_cuota: 'asc' } } } },
      },
    });
  }

  async findCreditosByClienteId(clienteId) {
    return prisma.creditos.findMany({
      where: { cliente_id: clienteId, estado: { not: 'CANCELADO' } },
      include: {
        productos: true,
        cronogramas: {
          include: {
            cuotas: {
              where: { estado: { in: ['PENDIENTE', 'VENCIDA'] } },
              orderBy: { numero_cuota: 'asc' },
              take: 3,
            },
          },
        },
      },
      orderBy: { created_at: 'desc' },
    });
  }

  async findAllCreditos({ estado, banda_mora, page = 1, limit = 20 }) {
    const { skip, take } = getPagination(page, limit);
    const where = {};
    if (estado) where.estado = estado;
    if (banda_mora) where.banda_mora = banda_mora;

    const [data, total] = await prisma.$transaction([
      prisma.creditos.findMany({
        where,
        skip,
        take,
        include: { clientes: { select: { nombres: true, apellidos: true, dni: true } }, productos: true },
        orderBy: { created_at: 'desc' },
      }),
      prisma.creditos.count({ where }),
    ]);
    return { data, total };
  }

  async updateCredito(id, data, tx = prisma) {
    return tx.creditos.update({ where: { id }, data });
  }

  async getActiveLoanObligations(clienteId) {
    return prisma.creditos.aggregate({
      where: { cliente_id: clienteId, estado: 'ACTIVO' },
      _sum: { cuota_mensual: true },
    });
  }

  // -------- CRONOGRAMAS & CUOTAS --------
  async createCronograma(creditoId, tx = prisma) {
    return tx.cronogramas.create({ data: { credito_id: creditoId } });
  }

  async createCuotas(cuotasData, tx = prisma) {
    return tx.cuotas.createMany({ data: cuotasData });
  }

  async findCuotaById(id) {
    return prisma.cuotas.findUnique({ where: { id }, include: { cronogramas: true } });
  }

  async findCuotasPendientes(fechaLimite) {
    return prisma.cuotas.findMany({
      where: {
        estado: { in: ['PENDIENTE', 'VENCIDA', 'PARCIAL'] },
        fecha_vencimiento: { lte: fechaLimite },
      },
      include: { cronogramas: { include: { creditos: { include: { clientes: true } } } } },
    });
  }

  async updateCuota(id, data, tx = prisma) {
    return tx.cuotas.update({ where: { id }, data });
  }

  async findProximasCuotas(clienteId, dias = 5) {
    const limite = new Date();
    limite.setDate(limite.getDate() + dias);

    const creditos = await prisma.creditos.findMany({
      where: { cliente_id: clienteId, estado: 'ACTIVO' },
      select: { id: true },
    });
    const creditoIds = creditos.map((c) => c.id);
    if (!creditoIds.length) return [];

    return prisma.cuotas.findMany({
      where: {
        cronogramas: { credito_id: { in: creditoIds } },
        estado: 'PENDIENTE',
        fecha_vencimiento: { lte: limite },
      },
      include: { cronogramas: { include: { creditos: { select: { id: true, monto: true } } } } },
      orderBy: { fecha_vencimiento: 'asc' },
    });
  }

  // -------- RECUPERACIONES --------
  async createRecuperacion(data) {
    return prisma.recuperaciones.create({ data });
  }

  async findRecuperacionesByCreditoId(creditoId) {
    return prisma.recuperaciones.findMany({
      where: { credito_id: creditoId },
      orderBy: { created_at: 'desc' },
    });
  }

  async findCarteraMora() {
    return prisma.creditos.groupBy({
      by: ['banda_mora'],
      where: { banda_mora: { not: 'Normal' }, estado: 'ACTIVO' },
      _count: { id: true },
      _sum: { saldo_capital: true },
    });
  }

  async findCreditosEnMora({ banda, page = 1, limit = 20 }) {
    const { skip, take } = getPagination(page, limit);
    const where = { estado: 'ACTIVO', banda_mora: { not: 'Normal' } };
    if (banda) where.banda_mora = banda;

    const [data, total] = await prisma.$transaction([
      prisma.creditos.findMany({
        where,
        skip,
        take,
        include: {
          clientes: { select: { nombres: true, apellidos: true, dni: true, telefono: true } },
          productos: true,
        },
        orderBy: { dias_mora: 'desc' },
      }),
      prisma.creditos.count({ where }),
    ]);
    return { data, total };
  }

  async createGestionCobranza(data) {
    return prisma.gestiones_cobranza.create({ data });
  }

  async findGestionesByCreditoId(creditoId, { page = 1, limit = 20 }) {
    const { skip, take } = getPagination(page, limit);
    const [data, total] = await prisma.$transaction([
      prisma.gestiones_cobranza.findMany({
        where: { credito_id: creditoId },
        skip,
        take,
        orderBy: { created_at: 'desc' },
      }),
      prisma.gestiones_cobranza.count({ where: { credito_id: creditoId } }),
    ]);
    return { data, total };
  }
}

module.exports = new CreditoRepository();
