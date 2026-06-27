const prisma = require('../config/database');
const movimientoRepository = require('../repositories/movimientoRepository');
const creditoRepository = require('../repositories/creditoRepository');
const cuentaRepository = require('../repositories/cuentaRepository');
const { success, notFound } = require('../utils/response');

const getClienteDashboard = async (req, res, next) => {
  try {
    const clienteId = req.user.cliente_id;
    if (!clienteId) return notFound(res, 'No tiene cuenta de cliente asociada.');

    const [cuentas, creditos, movimientos, proximasCuotas, noLeidas] = await Promise.all([
      cuentaRepository.findByClienteId(clienteId),
      creditoRepository.findCreditosByClienteId(clienteId),
      movimientoRepository.findRecentByClienteId(clienteId, 10),
      creditoRepository.findProximasCuotas(clienteId, 5),
      prisma.notificaciones.count({ where: { usuario_id: req.user.id, leida: false } }),
    ]);

    const saldoTotal = cuentas.reduce((sum, c) => sum + Number(c.saldo), 0);
    const saldoDisponible = cuentas.reduce((sum, c) => sum + Number(c.saldo_disponible), 0);

    const alerts = proximasCuotas.map((c) => ({
      tipo: 'CUOTA_PROXIMA',
      mensaje: `Cuota #${c.numero_cuota} vence el ${new Date(c.fecha_vencimiento).toLocaleDateString('es-PE')} por S/ ${Number(c.cuota_total).toFixed(2)}`,
      fecha_vencimiento: c.fecha_vencimiento,
      credito_id: c.cronogramas.credito_id,
    }));

    return success(res, {
      saldo_total: saldoTotal,
      saldo_disponible: saldoDisponible,
      numero_cuentas: cuentas.length,
      cuentas,
      creditos_activos: creditos,
      ultimos_movimientos: movimientos,
      alertas: alerts,
      notificaciones_no_leidas: noLeidas,
    });
  } catch (err) { next(err); }
};

module.exports = { getClienteDashboard };
