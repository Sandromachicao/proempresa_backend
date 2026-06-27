const reporteService = require('../services/reporteService');
const { success } = require('../utils/response');

const getDashboard = async (req, res, next) => {
  try {
    const result = await reporteService.getDashboardEjecutivo();
    return success(res, result);
  } catch (err) { next(err); }
};

const getReporteMora = async (req, res, next) => {
  try {
    const result = await reporteService.getReporteMora();
    return success(res, result);
  } catch (err) { next(err); }
};

const getReporteDesembolsos = async (req, res, next) => {
  try {
    const { desde, hasta } = req.query;
    if (!desde || !hasta) return res.status(422).json({ success: false, message: 'Parametros desde y hasta requeridos.' });
    const result = await reporteService.getReporteDesembolsos({ desde, hasta });
    return success(res, result);
  } catch (err) { next(err); }
};

const getCartera = async (req, res, next) => {
  try {
    const result = await reporteService.getCarteraSummary();
    return success(res, result);
  } catch (err) { next(err); }
};

module.exports = { getDashboard, getReporteMora, getReporteDesembolsos, getCartera };
