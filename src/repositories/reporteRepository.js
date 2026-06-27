const prisma = require('../config/database');

class ReporteRepository {
  async getCarteraSummary() {
    const [total, activos, mora] = await prisma.$transaction([
      prisma.creditos.aggregate({ _sum: { saldo_capital: true }, _count: { id: true } }),
      prisma.creditos.aggregate({
        where: { estado: 'ACTIVO', banda_mora: 'Normal' },
        _sum: { saldo_capital: true },
        _count: { id: true },
      }),
      prisma.creditos.aggregate({
        where: { estado: 'ACTIVO', banda_mora: { not: 'Normal' } },
        _sum: { saldo_capital: true },
        _count: { id: true },
      }),
    ]);

    return { total, activos, mora };
  }

  async getDesembolsosPeriodo(desde, hasta) {
    return prisma.creditos.groupBy({
      by: ['fecha_desembolso'],
      where: {
        fecha_desembolso: {
          gte: new Date(desde),
          lte: new Date(hasta),
        },
      },
      _count: { id: true },
      _sum: { monto: true },
      orderBy: { fecha_desembolso: 'asc' },
    });
  }

  async getMoraByBanda() {
    return prisma.creditos.groupBy({
      by: ['banda_mora'],
      where: { estado: 'ACTIVO' },
      _count: { id: true },
      _sum: { saldo_capital: true },
      orderBy: { banda_mora: 'asc' },
    });
  }

  async getKpisDashboard() {
    const [
      totalClientes,
      clientesActivos,
      totalCuentas,
      totalCreditos,
      desembolsosMes,
    ] = await prisma.$transaction([
      prisma.clientes.count(),
      prisma.clientes.count({ where: { activo: true } }),
      prisma.cuentas.count({ where: { estado: 'ACTIVA' } }),
      prisma.creditos.count({ where: { estado: 'ACTIVO' } }),
      prisma.creditos.aggregate({
        where: {
          fecha_desembolso: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          },
        },
        _sum: { monto: true },
        _count: { id: true },
      }),
    ]);

    return { totalClientes, clientesActivos, totalCuentas, totalCreditos, desembolsosMes };
  }

  async getSolicitudesPorEstado() {
    return prisma.solicitudes_credito.groupBy({
      by: ['estado'],
      _count: { id: true },
      _sum: { monto_solicitado: true },
    });
  }
}

module.exports = new ReporteRepository();
