const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const authRepository = require('../repositories/authRepository');
const { jwt: jwtConfig, refreshToken: rtConfig, bcrypt: bcryptConfig } = require('../config/jwt');
const { audit } = require('../middlewares/auditLogger');
const logger = require('../utils/logger');

class AuthService {
  async register({ email, password, nombre_completo, dni, telefono }) {
    // Check duplicates
    const [existingEmail, existingDni] = await Promise.all([
      authRepository.findUserByEmail(email),
      authRepository.findUserByDni(dni),
    ]);

    if (existingEmail || existingDni) {
      const err = new Error('Las credenciales ya están registradas en el sistema.');
      err.statusCode = 409;
      throw err;
    }

    const password_hash = await bcrypt.hash(password, bcryptConfig.rounds);
    const clienteRole = await authRepository.findRoleByName('CLIENTE');

    const user = await authRepository.createUser({
      email,
      password_hash,
      nombre_completo,
      dni,
      telefono,
      usuarios_roles: { create: { rol_id: clienteRole.id } },
    });

    return { id: user.id, email: user.email, nombre_completo: user.nombre_completo };
  }

  async login({ email, password, ip, userAgent }) {
    const user = await authRepository.findUserByEmail(email);

    if (!user) {
      const err = new Error('Credenciales incorrectas.');
      err.statusCode = 401;
      throw err;
    }

    // Check if account is blocked
    if (user.bloqueado) {
      if (user.bloqueado_hasta && user.bloqueado_hasta > new Date()) {
        const err = new Error(`Cuenta bloqueada hasta ${user.bloqueado_hasta.toISOString()}. Intentelo mas tarde.`);
        err.statusCode = 401;
        throw err;
      } else {
        // Block expired - reset
        await authRepository.resetFailedAttempts(user.id);
      }
    }

    const passwordValid = await bcrypt.compare(password, user.password_hash);

    if (!passwordValid) {
      await authRepository.incrementFailedAttempts(user.id);
      const updated = await authRepository.findUserById(user.id);

      if (updated.intentos_fallidos >= 5) {
        const until = new Date(Date.now() + 15 * 60 * 1000);
        await authRepository.lockAccount(user.id, until);
        await audit({ usuario_id: user.id, accion: 'CUENTA_BLOQUEADA', entidad: 'usuarios', entidad_id: user.id, resultado: 'FALLO', ip, user_agent: userAgent });
      }

      const err = new Error('Credenciales incorrectas.');
      err.statusCode = 401;
      throw err;
    }

    if (!user.activo) {
      const err = new Error('Cuenta suspendida. Contacte al administrador.');
      err.statusCode = 401;
      throw err;
    }

    // Reset failed attempts
    await authRepository.resetFailedAttempts(user.id);

    // Build roles
    const roles = user.usuarios_roles.map((ur) => ur.roles.nombre);

    // Generate tokens
    const accessToken = this._generateAccessToken(user.id, roles);
    const { token: refreshToken, expiresAt } = this._generateRefreshToken();

    await authRepository.createRefreshToken({
      id: uuidv4(),
      usuario_id: user.id,
      token: refreshToken,
      expires_at: expiresAt,
      ip,
    });

    await audit({ usuario_id: user.id, accion: 'LOGIN', entidad: 'usuarios', entidad_id: user.id, resultado: 'EXITO', ip, user_agent: userAgent });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        nombre_completo: user.nombre_completo,
        roles,
        cliente_id: user.cliente_id,
      },
    };
  }

  async refreshAccessToken(oldRefreshToken) {
    const tokenRecord = await authRepository.findRefreshToken(oldRefreshToken);

    if (!tokenRecord || tokenRecord.revocado || tokenRecord.expires_at < new Date()) {
      const err = new Error('Refresh token invalido o expirado.');
      err.statusCode = 401;
      throw err;
    }

    const user = tokenRecord.usuarios;
    if (!user.activo) {
      const err = new Error('Cuenta suspendida.');
      err.statusCode = 401;
      throw err;
    }

    // Revoke old token (rotation)
    await authRepository.revokeRefreshToken(oldRefreshToken);

    const roles = (await authRepository.findUserById(user.id)).usuarios_roles.map((ur) => ur.roles.nombre);

    const accessToken = this._generateAccessToken(user.id, roles);
    const { token: newRefreshToken, expiresAt } = this._generateRefreshToken();

    await authRepository.createRefreshToken({
      id: uuidv4(),
      usuario_id: user.id,
      token: newRefreshToken,
      expires_at: expiresAt,
    });

    return { accessToken, refreshToken: newRefreshToken };
  }

  async logout(refreshToken, userId, ip) {
    if (refreshToken) {
      await authRepository.revokeRefreshToken(refreshToken).catch(() => {});
    }
    await audit({ usuario_id: userId, accion: 'LOGOUT', entidad: 'usuarios', entidad_id: userId, resultado: 'EXITO', ip });
  }

  async changePassword({ userId, currentPassword, newPassword, ip }) {
    const user = await authRepository.findUserById(userId);
    const valid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!valid) {
      const err = new Error('La contraseña actual es incorrecta.');
      err.statusCode = 422;
      throw err;
    }

    const newHash = await bcrypt.hash(newPassword, bcryptConfig.rounds);
    await authRepository.updateUser(userId, { password_hash: newHash });
    await authRepository.revokeAllUserTokens(userId);
    await audit({ usuario_id: userId, accion: 'CAMBIO_PASSWORD', entidad: 'usuarios', entidad_id: userId, resultado: 'EXITO', ip });
  }

  async assignRole(targetUserId, roleName, adminId) {
    const role = await authRepository.findRoleByName(roleName);
    if (!role) {
      const err = new Error(`Rol '${roleName}' no existe.`);
      err.statusCode = 422;
      throw err;
    }
    await authRepository.assignRole(targetUserId, role.id);
    await authRepository.revokeAllUserTokens(targetUserId);
    await audit({ usuario_id: adminId, accion: 'ASIGNAR_ROL', entidad: 'usuarios', entidad_id: targetUserId, detalle: roleName });
  }

  async removeRole(targetUserId, roleName, adminId) {
    const role = await authRepository.findRoleByName(roleName);
    if (!role) {
      const err = new Error(`Rol '${roleName}' no existe.`);
      err.statusCode = 422;
      throw err;
    }
    await authRepository.removeRole(targetUserId, role.id);
    await authRepository.revokeAllUserTokens(targetUserId);
    await audit({ usuario_id: adminId, accion: 'REVOCAR_ROL', entidad: 'usuarios', entidad_id: targetUserId, detalle: roleName });
  }

  _generateAccessToken(userId, roles) {
    return jwt.sign({ id: userId, roles }, jwtConfig.secret, { expiresIn: jwtConfig.expiresIn });
  }

  _generateRefreshToken() {
    const token = uuidv4() + '-' + uuidv4();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    return { token, expiresAt };
  }
}

module.exports = new AuthService();
