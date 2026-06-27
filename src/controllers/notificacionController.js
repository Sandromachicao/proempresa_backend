const notificacionService = require('../services/notificacionService');
const { success, paginated } = require('../utils/response');
const { buildPaginationMeta } = require('../utils/helpers');

const getMisNotificaciones = async (req, res, next) => {
  try {
    const { soloNoLeidas, page = 1, limit = 20 } = req.query;
    const { data, total } = await notificacionService.getByUsuario(req.user.id, {
      soloNoLeidas: soloNoLeidas === 'true',
      page, limit,
    });
    return paginated(res, data, buildPaginationMeta(total, page, limit));
  } catch (err) { next(err); }
};

const marcarLeida = async (req, res, next) => {
  try {
    await notificacionService.marcarLeida(req.params.id, req.user.id);
    return success(res, null, 'Notificacion marcada como leida.');
  } catch (err) { next(err); }
};

const marcarTodasLeidas = async (req, res, next) => {
  try {
    await notificacionService.marcarTodasLeidas(req.user.id);
    return success(res, null, 'Todas las notificaciones marcadas como leidas.');
  } catch (err) { next(err); }
};

const countNoLeidas = async (req, res, next) => {
  try {
    const count = await notificacionService.countNoLeidas(req.user.id);
    return success(res, { count });
  } catch (err) { next(err); }
};

module.exports = { getMisNotificaciones, marcarLeida, marcarTodasLeidas, countNoLeidas };
