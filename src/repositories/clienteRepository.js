const prisma = require('../config/database');
const { getPagination } = require('../utils/helpers');

class ClienteRepository {
  async findAll({ q, page = 1, limit = 20 }) {
    const { skip, take } = getPagination(page, limit);
    const where = q
      ? {
          OR: [
            { dni: { contains: q, mode: 'insensitive' } },
            { nombres: { contains: q, mode: 'insensitive' } },
            { apellidos: { contains: q, mode: 'insensitive' } },
            { email: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {};

    const [data, total] = await prisma.$transaction([
      prisma.clientes.findMany({ where, skip, take, orderBy: { created_at: 'desc' } }),
      prisma.clientes.count({ where }),
    ]);

    return { data, total };
  }

  async findById(id) {
    return prisma.clientes.findUnique({
      where: { id },
      include: {
        cuentas: { where: { estado: 'ACTIVA' } },
        creditos: { where: { estado: 'ACTIVO' }, orderBy: { created_at: 'desc' }, take: 5 },
        usuarios: { select: { id: true, email: true, activo: true, ultimo_login: true } },
      },
    });
  }

  async findByDni(dni) {
    return prisma.clientes.findUnique({ where: { dni } });
  }

  async findByEmail(email) {
    return prisma.clientes.findUnique({ where: { email } });
  }

  async create(data) {
    return prisma.clientes.create({ data });
  }

  async update(id, data) {
    return prisma.clientes.update({ where: { id }, data });
  }

  async block(id, motivo) {
    return prisma.clientes.update({
      where: { id },
      data: { bloqueado: true, activo: false, motivo_bloqueo: motivo },
    });
  }

  async unblock(id) {
    return prisma.clientes.update({
      where: { id },
      data: { bloqueado: false, activo: true, motivo_bloqueo: null },
    });
  }

  async count() {
    return prisma.clientes.count();
  }

  async countActive() {
    return prisma.clientes.count({ where: { activo: true } });
  }
}

module.exports = new ClienteRepository();
