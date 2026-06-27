const creditoService = require('../services/creditoService');
const creditoRepository = require('../repositories/creditoRepository');
const { success, created, notFound, paginated } = require('../utils/response');
const { buildPaginationMeta } = require('../utils/helpers');

const simular = async (req, res, next) => {
  try {
    const { monto, plazoMeses, tea } = req.body;
    const result = creditoService.simular({ monto: parseFloat(monto), plazoMeses: parseInt(plazoMeses), tea: parseFloat(tea) });
    return success(res, result);
  } catch (err) { next(err); }
};

const crearSolicitud = async (req, res, next) => {
  try {
    const clienteId = req.user.roles.includes('CLIENTE') ? req.user.cliente_id : req.body.clienteId;
    if (!clienteId) return res.status(422).json({ success: false, message: 'clienteId es requerido.' });

    const result = await creditoService.crearSolicitud({
      clienteId,
      productoId: parseInt(req.body.productoId),
      montoSolicitado: parseFloat(req.body.montoSolicitado),
      plazoMeses: parseInt(req.body.plazoMeses),
      proposito: req.body.proposito,
      ingresoMensual: parseFloat(req.body.ingresoMensual),
      empleador: req.body.empleador,
      antiguedadLaboral: parseInt(req.body.antiguedadLaboral) || 0,
      usuarioId: req.user.id,
    });
    return created(res, result, 'Solicitud de credito creada.');
  } catch (err) { next(err); }
};

const getMisSolicitudes = async (req, res, next) => {
  try {
    const clienteId = req.user.cliente_id;
    if (!clienteId) return notFound(res, 'Sin cliente asociado.');
    const data = await creditoRepository.findSolicitudesByClienteId(clienteId);
    return success(res, data);
  } catch (err) { next(err); }
};

const getSolicitudById = async (req, res, next) => {
  try {
    const solicitud = await creditoRepository.findSolicitudById(req.params.id);
    if (!solicitud) return notFound(res, 'Solicitud no encontrada.');
    return success(res, solicitud);
  } catch (err) { next(err); }
};

const getAllSolicitudes = async (req, res, next) => {
  try {
    const { estado, page = 1, limit = 20 } = req.query;
    const { data, total } = await creditoRepository.findAllSolicitudes({ estado, page, limit });
    return paginated(res, data, buildPaginationMeta(total, page, limit));
  } catch (err) { next(err); }
};

const getSolicitudesParaAprobador = async (req, res, next) => {
  try {
    const data = await creditoService.getSolicitudesParaAprobador(req.user.roles);
    return success(res, data);
  } catch (err) { next(err); }
};

const aprobar = async (req, res, next) => {
  try {
    const result = await creditoService.aprobar({
      solicitudId: req.params.id,
      aprobadorId: req.user.id,
      aprobadorRoles: req.user.roles,
      comentarios: req.body.comentarios,
    });
    return success(res, result, 'Solicitud aprobada.');
  } catch (err) { next(err); }
};

const rechazar = async (req, res, next) => {
  try {
    const result = await creditoService.rechazar({
      solicitudId: req.params.id,
      aprobadorId: req.user.id,
      aprobadorRoles: req.user.roles,
      motivo: req.body.motivo,
    });
    return success(res, result);
  } catch (err) { next(err); }
};

const desembolsar = async (req, res, next) => {
  try {
    const result = await creditoService.desembolsar({
      solicitudId: req.params.id,
      cuentaDesembolsoId: req.body.cuentaDesembolsoId,
      usuarioId: req.user.id,
      usuarioRoles: req.user.roles,
    });
    return created(res, result, 'Credito desembolsado exitosamente.');
  } catch (err) { next(err); }
};

const getMisCreditos = async (req, res, next) => {
  try {
    const clienteId = req.user.cliente_id;
    if (!clienteId) return notFound(res, 'Sin cliente asociado.');
    const data = await creditoService.getCreditosByCliente(clienteId);
    return success(res, data);
  } catch (err) { next(err); }
};

const getCreditoById = async (req, res, next) => {
  try {
    const credito = await creditoService.getCreditoById(req.params.id);
    return success(res, credito);
  } catch (err) { next(err); }
};

const getCronograma = async (req, res, next) => {
  try {
    const cronogramas = await creditoService.getCronograma(req.params.id);
    return success(res, cronogramas);
  } catch (err) { next(err); }
};

const getAllCreditos = async (req, res, next) => {
  try {
    const { estado, banda_mora, page = 1, limit = 20 } = req.query;
    const { data, total } = await creditoRepository.findAllCreditos({ estado, banda_mora, page, limit });
    return paginated(res, data, buildPaginationMeta(total, page, limit));
  } catch (err) { next(err); }
};

module.exports = {
  simular, crearSolicitud, getMisSolicitudes, getSolicitudById, getAllSolicitudes,
  getSolicitudesParaAprobador, aprobar, rechazar, desembolsar, getMisCreditos,
  getCreditoById, getCronograma, getAllCreditos,
};
