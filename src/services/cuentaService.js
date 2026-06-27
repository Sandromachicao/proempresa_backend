const prisma = require('../config/database');
const cuentaRepository = require('../repositories/cuentaRepository');
const movimientoRepository = require('../repositories/movimientoRepository');
const clienteRepository = require('../repositories/clienteRepository');
const { generateAccountNumber } = require('../utils/helpers');
const { audit } = require('../middlewares/auditLogger');
const PDFDocument = require('pdfkit');

class CuentaService {
  async getCuentasByCliente(clienteId) {
    return cuentaRepository.findByClienteId(clienteId);
  }

  async getCuentaById(cuentaId, clienteId = null) {
    const cuenta = await cuentaRepository.findById(cuentaId);
    if (!cuenta) {
      const err = new Error('Cuenta no encontrada.');
      err.statusCode = 404;
      throw err;
    }

    // If clienteId provided, verify ownership
    if (clienteId && cuenta.cliente_id !== clienteId) {
      const err = new Error('No tiene acceso a esta cuenta.');
      err.statusCode = 403;
      throw err;
    }
    return cuenta;
  }

  async openCuenta({ clienteId, productoId, usuarioId }) {
    const cliente = await clienteRepository.findById(clienteId);
    if (!cliente || !cliente.activo) {
      const err = new Error('Cliente no encontrado o inactivo.');
      err.statusCode = 422;
      throw err;
    }

    let numeroCuenta;
    let exists = true;
    while (exists) {
      numeroCuenta = generateAccountNumber();
      const check = await cuentaRepository.findByNumeroCuenta(numeroCuenta);
      exists = !!check;
    }

    const cuenta = await cuentaRepository.create({
      numero_cuenta: numeroCuenta,
      cliente_id: clienteId,
      producto_id: productoId,
      saldo: 0,
      saldo_disponible: 0,
    });

    await audit({ usuario_id: usuarioId, accion: 'ABRIR_CUENTA', entidad: 'cuentas', entidad_id: cuenta.id });
    return cuenta;
  }

  async depositar({ cuentaId, monto, descripcion, canal = 'HOME_BANKING', usuarioId, clienteId }) {
    if (monto <= 0) {
      const err = new Error('El monto del deposito debe ser mayor a 0.');
      err.statusCode = 422;
      throw err;
    }

    const cuenta = await cuentaRepository.findById(cuentaId);
    if (!cuenta || cuenta.estado !== 'ACTIVA') {
      const err = new Error('Cuenta no encontrada o inactiva.');
      err.statusCode = 404;
      throw err;
    }

    if (clienteId && cuenta.cliente_id !== clienteId) {
      const err = new Error('No tiene acceso a esta cuenta.');
      err.statusCode = 403;
      throw err;
    }

    const saldoAnterior = Number(cuenta.saldo);
    const nuevoSaldo = saldoAnterior + monto;

    await prisma.$transaction(async (tx) => {
      await cuentaRepository.updateSaldo(cuentaId, nuevoSaldo, nuevoSaldo, tx);
      await movimientoRepository.create({
        cuenta_id: cuentaId,
        tipo: 'DEPOSITO',
        monto,
        saldo_anterior: saldoAnterior,
        saldo_posterior: nuevoSaldo,
        descripcion: descripcion || 'Deposito',
        canal,
        usuario_id: usuarioId,
      }, tx);
    });

    return { saldo: nuevoSaldo, monto, tipo: 'DEPOSITO' };
  }

  async retirar({ cuentaId, monto, descripcion, canal = 'HOME_BANKING', usuarioId, clienteId }) {
    if (monto <= 0) {
      const err = new Error('El monto del retiro debe ser mayor a 0.');
      err.statusCode = 422;
      throw err;
    }

    const cuenta = await cuentaRepository.findById(cuentaId);
    if (!cuenta || cuenta.estado !== 'ACTIVA') {
      const err = new Error('Cuenta no encontrada o inactiva.');
      err.statusCode = 404;
      throw err;
    }

    if (clienteId && cuenta.cliente_id !== clienteId) {
      const err = new Error('No tiene acceso a esta cuenta.');
      err.statusCode = 403;
      throw err;
    }

    const saldoDisponible = Number(cuenta.saldo_disponible);
    if (monto > saldoDisponible) {
      const err = new Error('Saldo insuficiente.');
      err.statusCode = 422;
      throw err;
    }

    const nuevoSaldo = Number(cuenta.saldo) - monto;

    await prisma.$transaction(async (tx) => {
      await cuentaRepository.updateSaldo(cuentaId, nuevoSaldo, nuevoSaldo, tx);
      await movimientoRepository.create({
        cuenta_id: cuentaId,
        tipo: 'RETIRO',
        monto: -monto,
        saldo_anterior: Number(cuenta.saldo),
        saldo_posterior: nuevoSaldo,
        descripcion: descripcion || 'Retiro',
        canal,
        usuario_id: usuarioId,
      }, tx);
    });

    return { saldo: nuevoSaldo, monto, tipo: 'RETIRO' };
  }

  async transferir({ cuentaOrigenId, cuentaDestinoRef, monto, descripcion, tipo = 'PROPIA', usuarioId, clienteId }) {
    if (monto <= 0) {
      const err = new Error('El monto de la transferencia debe ser mayor a 0.');
      err.statusCode = 422;
      throw err;
    }

    const cuentaOrigen = await cuentaRepository.findById(cuentaOrigenId);
    if (!cuentaOrigen || cuentaOrigen.estado !== 'ACTIVA') {
      const err = new Error('Cuenta origen no encontrada o inactiva.');
      err.statusCode = 404;
      throw err;
    }

    if (clienteId && cuentaOrigen.cliente_id !== clienteId) {
      const err = new Error('No tiene acceso a la cuenta origen.');
      err.statusCode = 403;
      throw err;
    }

    // Find destination by ID or account number
    const cuentaDestino = cuentaDestinoRef.length === 13
      ? await cuentaRepository.findByNumeroCuenta(cuentaDestinoRef)
      : await cuentaRepository.findById(cuentaDestinoRef);

    if (!cuentaDestino || cuentaDestino.estado !== 'ACTIVA') {
      const err = new Error('Cuenta destino no encontrada.');
      err.statusCode = 404;
      throw err;
    }

    if (cuentaOrigen.id === cuentaDestino.id) {
      const err = new Error('La cuenta origen y destino no pueden ser la misma.');
      err.statusCode = 422;
      throw err;
    }

    if (Number(cuentaOrigen.saldo_disponible) < monto) {
      const err = new Error('Saldo insuficiente.');
      err.statusCode = 422;
      throw err;
    }

    const saldoOrigenAntes = Number(cuentaOrigen.saldo);
    const saldoDestinoAntes = Number(cuentaDestino.saldo);

    await prisma.$transaction(async (tx) => {
      // Debit origin
      await cuentaRepository.updateSaldo(cuentaOrigenId, saldoOrigenAntes - monto, saldoOrigenAntes - monto, tx);
      // Credit destination
      await cuentaRepository.updateSaldo(cuentaDestino.id, saldoDestinoAntes + monto, saldoDestinoAntes + monto, tx);

      // Record movements
      await movimientoRepository.create({
        cuenta_id: cuentaOrigenId,
        tipo: 'TRANSFERENCIA',
        monto: -monto,
        saldo_anterior: saldoOrigenAntes,
        saldo_posterior: saldoOrigenAntes - monto,
        descripcion: descripcion || `Transferencia a cuenta ${cuentaDestino.numero_cuenta}`,
        referencia: cuentaDestino.numero_cuenta,
        canal: 'HOME_BANKING',
        usuario_id: usuarioId,
      }, tx);

      await movimientoRepository.create({
        cuenta_id: cuentaDestino.id,
        tipo: 'TRANSFERENCIA',
        monto,
        saldo_anterior: saldoDestinoAntes,
        saldo_posterior: saldoDestinoAntes + monto,
        descripcion: descripcion || `Transferencia de cuenta ${cuentaOrigen.numero_cuenta}`,
        referencia: cuentaOrigen.numero_cuenta,
        canal: 'HOME_BANKING',
        usuario_id: usuarioId,
      }, tx);

      // Record transfer
      await tx.transferencias.create({
        data: {
          cuenta_origen_id: cuentaOrigenId,
          cuenta_destino_id: cuentaDestino.id,
          monto,
          descripcion,
          tipo,
          usuario_id: usuarioId,
        },
      });
    });

    await audit({ usuario_id: usuarioId, accion: 'TRANSFERENCIA', entidad: 'transferencias', detalle: `${monto} de ${cuentaOrigen.numero_cuenta} a ${cuentaDestino.numero_cuenta}` });
    return { mensaje: 'Transferencia completada exitosamente.', monto, destino: cuentaDestino.numero_cuenta };
  }

  async getMovimientos(cuentaId, filters, clienteId = null) {
    if (clienteId) {
      const ok = await cuentaRepository.isOwner(cuentaId, clienteId);
      if (!ok) {
        const err = new Error('No tiene acceso a esta cuenta.');
        err.statusCode = 403;
        throw err;
      }
    }
    return movimientoRepository.findByCuentaId(cuentaId, filters);
  }

  async generateEstadoCuentaPDF(cuentaId, desde, hasta, clienteId) {
    if (clienteId) {
      const ok = await cuentaRepository.isOwner(cuentaId, clienteId);
      if (!ok) {
        const err = new Error('No tiene acceso a esta cuenta.');
        err.statusCode = 403;
        throw err;
      }
    }

    const cuenta = await cuentaRepository.findById(cuentaId);
    const movimientos = await movimientoRepository.findForEstadoCuenta(cuentaId, desde, hasta);

    return new Promise((resolve, reject) => {
      const buffers = [];
      const doc = new PDFDocument({ size: 'A4', margin: 50 });

      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      // Header
      doc.fontSize(20).fillColor('#1B4F72').text('FINANCIERA PROEMPRESA', { align: 'center' });
      doc.fontSize(12).fillColor('#566573').text('Estado de Cuenta', { align: 'center' });
      doc.moveDown();
      doc.fontSize(10).fillColor('#000');

      // Account info
      doc.text(`Numero de Cuenta: ${cuenta.numero_cuenta}`);
      doc.text(`Cliente: ${cuenta.clientes.nombres} ${cuenta.clientes.apellidos}`);
      doc.text(`DNI: ${cuenta.clientes.dni}`);
      doc.text(`Periodo: ${desde} al ${hasta}`);
      doc.text(`Saldo Actual: S/ ${Number(cuenta.saldo).toFixed(2)}`);
      doc.moveDown();

      // Table header
      doc.fontSize(9).fillColor('#1B4F72');
      doc.text('FECHA', 50, doc.y, { width: 80 });
      doc.text('TIPO', 130, doc.y - 11, { width: 100 });
      doc.text('DESCRIPCION', 230, doc.y - 11, { width: 150 });
      doc.text('MONTO', 380, doc.y - 11, { width: 80, align: 'right' });
      doc.text('SALDO', 460, doc.y - 11, { width: 80, align: 'right' });
      doc.moveDown(0.5);
      doc.fillColor('#000').moveTo(50, doc.y).lineTo(540, doc.y).stroke();
      doc.moveDown(0.3);

      // Rows
      doc.fontSize(8);
      movimientos.forEach((m) => {
        if (doc.y > 720) { doc.addPage(); }
        const fecha = new Date(m.created_at).toLocaleDateString('es-PE');
        const monto = Number(m.monto).toFixed(2);
        const saldo = Number(m.saldo_posterior).toFixed(2);
        doc.text(fecha, 50, doc.y, { width: 80 });
        doc.text(m.tipo, 130, doc.y - 9, { width: 100 });
        doc.text((m.descripcion || '').slice(0, 30), 230, doc.y - 9, { width: 150 });
        doc.text(`S/ ${monto}`, 380, doc.y - 9, { width: 80, align: 'right' });
        doc.text(`S/ ${saldo}`, 460, doc.y - 9, { width: 80, align: 'right' });
        doc.moveDown(0.5);
      });

      doc.end();
    });
  }
}

module.exports = new CuentaService();
