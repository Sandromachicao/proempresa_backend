const recuperacionService = require('../services/recuperacionService');
const { success, created, paginated } = require('../utils/response');
const { buildPaginationMeta } = require('../utils/helpers');

const getCarteraMora = async (req, res, next) => {
  try {
    const { banda, page = 1, limit = 20 } = req.query;
    const { data, total } = await recuperacionService.getCarteraMora({ banda, page, limit });
    return paginated(res, data, buildPaginationMeta(total, page, limit));
  } catch (err) { next(err); }
};

const getKpisMora = async (req, res, next) => {
  try {
    const result = await recuperacionService.getKpisMora();
    return success(res, result);
  } catch (err) { next(err); }
};

const registrarGestion = async (req, res, next) => {
  try {
    const { tipoGestion, resultado, montoCompromiso, fechaCompromiso, observaciones } = req.body;
    const result = await recuperacionService.registrarGestion({
      creditoId: req.params.creditoId,
      tipoGestion,
      resultado,
      montoCompromiso: montoCompromiso ? parseFloat(montoCompromiso) : null,
      fechaCompromiso,
      observaciones,
      usuarioId: req.user.id,
    });
    return created(res, result, 'Gestion registrada exitosamente.');
  } catch (err) { next(err); }
};

const getHistorialGestiones = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const { data, total } = await recuperacionService.getHistorialGestiones(req.params.creditoId, { page, limit });
    return paginated(res, data, buildPaginationMeta(total, page, limit));
  } catch (err) { next(err); }
};

const getHistorialBandas = async (req, res, next) => {
  try {
    const data = await recuperacionService.getRecuperacionesByCreditoId(req.params.creditoId);
    return success(res, data);
  } catch (err) { next(err); }
};

const procesarMoraManual = async (req, res, next) => {
  try {
    const result = await recuperacionService.procesarMoraDiaria();
    return success(res, result, 'Proceso de mora ejecutado.');
  } catch (err) { next(err); }
};

module.exports = { getCarteraMora, getKpisMora, registrarGestion, getHistorialGestiones, getHistorialBandas, procesarMoraManual };
