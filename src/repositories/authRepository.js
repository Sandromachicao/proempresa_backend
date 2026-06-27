const prisma = require('../config/database');

class AuthRepository {
  async findUserByEmail(email) {
    return prisma.usuarios.findUnique({
      where: { email },
      include: {
        usuarios_roles: {
          include: {
            roles: {
              include: { roles_permisos: { include: { permisos: true } } },
            },
          },
        },
        clientes: true,
      },
    });
  }

  async findUserById(id) {
    return prisma.usuarios.findUnique({
      where: { id },
      include: {
        usuarios_roles: { include: { roles: true } },
        clientes: true,
      },
    });
  }

  async findUserByDni(dni) {
    return prisma.usuarios.findUnique({ where: { dni } });
  }

  async createUser(data) {
    return prisma.usuarios.create({
      data,
      include: { usuarios_roles: { include: { roles: true } } },
    });
  }

  async updateUser(id, data) {
    return prisma.usuarios.update({ where: { id }, data });
  }

  async incrementFailedAttempts(userId) {
    return prisma.usuarios.update({
      where: { id: userId },
      data: { intentos_fallidos: { increment: 1 } },
    });
  }

  async lockAccount(userId, until) {
    return prisma.usuarios.update({
      where: { id: userId },
      data: { bloqueado: true, bloqueado_hasta: until },
    });
  }

  async resetFailedAttempts(userId) {
    return prisma.usuarios.update({
      where: { id: userId },
      data: { intentos_fallidos: 0, bloqueado: false, bloqueado_hasta: null, ultimo_login: new Date() },
    });
  }

  async createRefreshToken(data) {
    return prisma.refresh_tokens.create({ data });
  }

  async findRefreshToken(token) {
    return prisma.refresh_tokens.findUnique({
      where: { token },
      include: { usuarios: true },
    });
  }

  async revokeRefreshToken(token) {
    return prisma.refresh_tokens.update({ where: { token }, data: { revocado: true } });
  }

  async revokeAllUserTokens(userId) {
    return prisma.refresh_tokens.updateMany({
      where: { usuario_id: userId, revocado: false },
      data: { revocado: true },
    });
  }

  async assignRole(userId, rolId) {
    return prisma.usuarios_roles.upsert({
      where: { usuario_id_rol_id: { usuario_id: userId, rol_id: rolId } },
      create: { usuario_id: userId, rol_id: rolId },
      update: {},
    });
  }

  async removeRole(userId, rolId) {
    return prisma.usuarios_roles.deleteMany({
      where: { usuario_id: userId, rol_id: rolId },
    });
  }

  async findRoleByName(nombre) {
    return prisma.roles.findUnique({ where: { nombre } });
  }

  async findAllRoles() {
    return prisma.roles.findMany({ where: { activo: true } });
  }
}

module.exports = new AuthRepository();
