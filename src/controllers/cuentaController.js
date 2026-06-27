const cuentaService = require('../services/cuentaService');
const cuentaRepository = require('../repositories/cuentaRepository');
const { success, created, notFound, paginated } = require('../utils/response');
const { buildPaginationMeta } = require('../utils/helpers');

const getMisCuentas = async (req, res, next) => {
  try {
    const clienteId = req.user.cliente_id;
    if (!clienteId) return notFound(res, 'No tiene cuenta de cliente asociada.');
    const cuentas = await cuentaService.getCuentasByCliente(clienteId);
    return success(res, cuentas);
  } catch (err) { next(err); }
};

const getCuentaById = async (req, res, next) => {
  try {
    const clienteId = req.user.roles.includes('CLIENTE') ? req.user.cliente_id : null;
    const cuenta = await cuentaService.getCuentaById(req.params.id, clienteId);
    return success(res, cuenta);
  } catch (err) { next(err); }
};

const openCuenta = async (req, res, next) => {
  try {
    const { clienteId, productoId } = req.body;
    const cuenta = await cuentaService.openCuenta({ clienteId, productoId, usuarioId: req.user.id });
    return created(res, cuenta, 'Cuenta abierta exitosamente.');
  } catch (err) { next(err); }
};

const depositar = async (req, res, next) => {
  try {
    const { monto, descripcion, canal } = req.body;
    const clienteId = req.user.roles.includes('CLIENTE') ? req.user.cliente_id : null;
    const result = await cuentaService.depositar({
      cuentaId: req.params.id,
      monto: parseFloat(monto),
      descripcion,
      canal: canal || 'HOME_BANKING',
      usuarioId: req.user.id,
      clienteId,
    });
    return success(res, result, 'Deposito realizado exitosamente.');
  } catch (err) { next(err); }
};

const retirar = async (req, res, next) => {
  try {
    const { monto, descripcion } = req.body;
    const clienteId = req.user.roles.includes('CLIENTE') ? req.user.cliente_id : null;
    const result = await cuentaService.retirar({
      cuentaId: req.params.id,
      monto: parseFloat(monto),
      descripcion,
      usuarioId: req.user.id,
      clienteId,
    });
    return success(res, result, 'Retiro realizado exitosamente.');
  } catch (err) { next(err); }
};

const transferir = async (req, res, next) => {
  try {
    const { cuentaDestinoRef, monto, descripcion, tipo } = req.body;
    const clienteId = req.user.roles.includes('CLIENTE') ? req.user.cliente_id : null;
    const result = await cuentaService.transferir({
      cuentaOrigenId: req.params.id,
      cuentaDestinoRef,
      monto: parseFloat(monto),
      descripcion,
      tipo,
      usuarioId: req.user.id,
      clienteId,
    });
    return success(res, result, 'Transferencia realizada exitosamente.');
  } catch (err) { next(err); }
};

const getMovimientos = async (req, res, next) => {
  try {
    const { desde, hasta, page = 1, limit = 20 } = req.query;
    const clienteId = req.user.roles.includes('CLIENTE') ? req.user.cliente_id : null;
    const { data, total } = await cuentaService.getMovimientos(req.params.id, { desde, hasta, page, limit }, clienteId);
    return paginated(res, data, buildPaginationMeta(total, page, limit));
  } catch (err) { next(err); }
};

const getEstadoCuenta = async (req, res, next) => {
  try {
    const { desde, hasta } = req.query;
    if (!desde || !hasta) return res.status(422).json({ success: false, message: 'Parametros desde y hasta son requeridos.' });
    const clienteId = req.user.roles.includes('CLIENTE') ? req.user.cliente_id : null;
    const pdf = await cuentaService.generateEstadoCuentaPDF(req.params.id, desde, hasta, clienteId);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="estado-cuenta-${req.params.id}.pdf"`);
    res.send(pdf);
  } catch (err) { next(err); }
};

const getAllAdmin = async (req, res, next) => {
  try {
    const { estado, page = 1, limit = 20 } = req.query;
    const { data, total } = await cuentaRepository.findAll({ estado, page, limit });
    return paginated(res, data, buildPaginationMeta(total, page, limit));
  } catch (err) { next(err); }
};

module.exports = { getMisCuentas, getCuentaById, openCuenta, depositar, retirar, transferir, getMovimientos, getEstadoCuenta, getAllAdmin };
