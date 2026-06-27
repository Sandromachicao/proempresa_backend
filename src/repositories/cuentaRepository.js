const prisma = require('../config/database');
const { getPagination } = require('../utils/helpers');

class CuentaRepository {
  async findByClienteId(clienteId) {
    return prisma.cuentas.findMany({
      where: { cliente_id: clienteId, estado: 'ACTIVA' },
      include: { productos: true },
      orderBy: { fecha_apertura: 'desc' },
    });
  }

  async findById(id) {
    return prisma.cuentas.findUnique({
      where: { id },
      include: { clientes: true, productos: true },
    });
  }

  async findByNumeroCuenta(numeroCuenta) {
    return prisma.cuentas.findUnique({
      where: { numero_cuenta: numeroCuenta },
      include: { clientes: true },
    });
  }

  async create(data) {
    return prisma.cuentas.create({ data, include: { productos: true } });
  }

  async updateSaldo(id, saldo, saldoDisponible, tx = prisma) {
    return tx.cuentas.update({
      where: { id },
      data: { saldo, saldo_disponible: saldoDisponible, updated_at: new Date() },
    });
  }

  async findAll({ estado, page = 1, limit = 20 }) {
    const { skip, take } = getPagination(page, limit);
    const where = estado ? { estado } : {};

    const [data, total] = await prisma.$transaction([
      prisma.cuentas.findMany({
        where,
        skip,
        take,
        include: { clientes: { select: { nombres: true, apellidos: true, dni: true } }, productos: true },
        orderBy: { created_at: 'desc' },
      }),
      prisma.cuentas.count({ where }),
    ]);

    return { data, total };
  }

  async countByClienteId(clienteId) {
    return prisma.cuentas.count({ where: { cliente_id: clienteId, estado: 'ACTIVA' } });
  }

  async isOwner(cuentaId, clienteId) {
    const cuenta = await prisma.cuentas.findFirst({
      where: { id: cuentaId, cliente_id: clienteId },
    });
    return !!cuenta;
  }
}

module.exports = new CuentaRepository();
