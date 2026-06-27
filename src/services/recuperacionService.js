const prisma = require('../config/database');
const creditoRepository = require('../repositories/creditoRepository');
const { getDelinquencyBand } = require('../utils/helpers');
const notificacionService = require('./notificacionService');
const logger = require('../utils/logger');

class RecuperacionService {
  /**
   * Daily job: evaluate all pending/overdue installments and update bands.
   * Called by cron scheduler.
   */
  async procesarMoraDiaria() {
    logger.info('Starting daily mora processing...');
    const hoy = new Date();
    hoy.setHours(23, 59, 59, 999);

    const cuotasVencidas = await creditoRepository.findCuotasPendientes(hoy);
    let procesadas = 0;

    for (const cuota of cuotasVencidas) {
      try {
        const fechaVenc = new Date(cuota.fecha_vencimiento);
        const diasMora = Math.floor((hoy - fechaVenc) / (1000 * 60 * 60 * 24));

        if (diasMora <= 0) continue;

        const bandaNueva = getDelinquencyBand(diasMora);

        // Update installment
        await creditoRepository.updateCuota(cuota.id, {
          estado: 'VENCIDA',
          dias_mora: diasMora,
        });

        // Get credit
        const credito = cuota.cronogramas.creditos;
        const bandaAnterior = credito.banda_mora;

        if (bandaAnterior !== bandaNueva) {
          // Update credit band
          let nuevoEstadoCredito = credito.estado;
          if (bandaNueva === 'Judicial') nuevoEstadoCredito = 'JUDICIAL';
          if (bandaNueva === 'Castigo') nuevoEstadoCredito = 'CASTIGADO';

          await creditoRepository.updateCredito(credito.id, {
            banda_mora: bandaNueva,
            dias_mora: diasMora,
            estado: nuevoEstadoCredito,
          });

          // Record transition
          await creditoRepository.createRecuperacion({
            credito_id: credito.id,
            banda_anterior: bandaAnterior,
            banda_nueva: bandaNueva,
            dias_mora: diasMora,
            saldo_mora: credito.saldo_capital,
            tipo_transicion: 'AUTOMATICA',
          });

          // Notify COBRANZA staff for Judicial transition
          if (bandaNueva === 'Judicial' || bandaNueva === 'Castigo') {
            const cobros = await prisma.usuarios.findMany({
              where: {
                activo: true,
                usuarios_roles: { some: { roles: { nombre: 'COBRANZA' } } },
              },
              select: { id: true },
            });
            for (const u of cobros) {
              await notificacionService.crear({
                usuarioId: u.id,
                tipo: 'ALERTA',
                titulo: `Credito en ${bandaNueva}`,
                mensaje: `Credito ${credito.id} del cliente ${credito.clientes?.nombres} ${credito.clientes?.apellidos} ha pasado a ${bandaNueva} con ${diasMora} dias de mora.`,
                datos_extra: { credito_id: credito.id, dias_mora: diasMora },
              });
            }
          }
        } else {
          // Just update days_mora on credit
          await creditoRepository.updateCredito(credito.id, { dias_mora: diasMora });
        }

        procesadas++;
      } catch (err) {
        logger.error(`Error processing cuota ${cuota.id}:`, err.message);
      }
    }

    logger.info(`Daily mora processing complete. Processed ${procesadas} installments.`);
    return { procesadas, total: cuotasVencidas.length };
  }

  async getCarteraMora({ banda, page, limit }) {
    return creditoRepository.findCreditosEnMora({ banda, page, limit });
  }

  async getKpisMora() {
    const bandas = await creditoRepository.findCarteraMora();
    const totalCartera = await prisma.creditos.aggregate({
      where: { estado: 'ACTIVO' },
      _sum: { saldo_capital: true },
      _count: { id: true },
    });

    const moraTotal = bandas.reduce((sum, b) => sum + Number(b._sum.saldo_capital || 0), 0);
    const tasaMora = totalCartera._sum.saldo_capital
      ? (moraTotal / Number(totalCartera._sum.saldo_capital)) * 100
      : 0;

    return {
      bandas: bandas.map((b) => ({
        banda: b.banda_mora,
        cantidad: b._count.id,
        monto: Number(b._sum.saldo_capital || 0),
        porcentaje: totalCartera._sum.saldo_capital
          ? Math.round((Number(b._sum.saldo_capital || 0) / Number(totalCartera._sum.saldo_capital)) * 10000) / 100
          : 0,
      })),
      cartera_total: Number(totalCartera._sum.saldo_capital || 0),
      creditos_total: totalCartera._count.id,
      mora_total: moraTotal,
      tasa_mora: Math.round(tasaMora * 100) / 100,
    };
  }

  async registrarGestion({ creditoId, tipoGestion, resultado, montoCompromiso, fechaCompromiso, observaciones, usuarioId }) {
    const credito = await creditoRepository.findCreditoById(creditoId);
    if (!credito) {
      const err = new Error('Credito no encontrado.'); err.statusCode = 404; throw err;
    }

    return creditoRepository.createGestionCobranza({
      credito_id: creditoId,
      tipo_gestion: tipoGestion,
      resultado,
      monto_compromiso: montoCompromiso || null,
      fecha_compromiso: fechaCompromiso ? new Date(fechaCompromiso) : null,
      observaciones,
      usuario_id: usuarioId,
    });
  }

  async getHistorialGestiones(creditoId, filters) {
    return creditoRepository.findGestionesByCreditoId(creditoId, filters);
  }

  async getRecuperacionesByCreditoId(creditoId) {
    return creditoRepository.findRecuperacionesByCreditoId(creditoId);
  }
}

module.exports = new RecuperacionService();
