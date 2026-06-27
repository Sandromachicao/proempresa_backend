const prisma = require('../config/database');
const creditoRepository = require('../repositories/creditoRepository');
const cuentaRepository = require('../repositories/cuentaRepository');
const clienteRepository = require('../repositories/clienteRepository');
const movimientoRepository = require('../repositories/movimientoRepository');
const {
  calculateFrenchPayment,
  generateAmortizationSchedule,
  calculateRDS,
  calculateCreditScore,
  getApprovalRoute,
  calculateAge,
} = require('../utils/helpers');
const { audit } = require('../middlewares/auditLogger');
const notificacionService = require('./notificacionService');
const logger = require('../utils/logger');

class CreditoService {
  // ==============================
  // SIMULATION
  // ==============================
  simular({ monto, plazoMeses, tea }) {
    if (monto <= 0 || plazoMeses <= 0 || tea <= 0) {
      const err = new Error('Parametros de simulacion invalidos.');
      err.statusCode = 422;
      throw err;
    }
    const { monthlyPayment, totalPayment, totalInterest } = calculateFrenchPayment(monto, tea, plazoMeses);
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() + 1);
    const schedule = generateAmortizationSchedule(monto, tea, plazoMeses, startDate);

    return {
      monto,
      plazo_meses: plazoMeses,
      tea: tea * 100,
      cuota_mensual: monthlyPayment,
      total_a_pagar: totalPayment,
      total_interes: totalInterest,
      cronograma_preview: schedule.slice(0, 3),
    };
  }

  // ==============================
  // SOLICITUD
  // ==============================
  async crearSolicitud({ clienteId, productoId, montoSolicitado, plazoMeses, proposito, ingresoMensual, empleador, antiguedadLaboral, usuarioId }) {
    // Eligibility checks
    const cliente = await clienteRepository.findById(clienteId);
    if (!cliente) {
      const err = new Error('Cliente no encontrado.'); err.statusCode = 404; throw err;
    }
    if (!cliente.activo || cliente.bloqueado) {
      const err = new Error('Cliente inactivo o bloqueado. No puede solicitar credito.'); err.statusCode = 422; throw err;
    }

    const age = calculateAge(cliente.fecha_nacimiento);
    if (age < 18) {
      const err = new Error('Debe tener al menos 18 anos para solicitar un credito.'); err.statusCode = 422; throw err;
    }

    const hasPending = await creditoRepository.hasPendingSolicitud(clienteId);
    if (hasPending) {
      const err = new Error('Ya tiene una solicitud de credito activa en proceso.'); err.statusCode = 422; throw err;
    }

    // Validate DNI (8 digits)
    if (!/^\d{8}$/.test(cliente.dni)) {
      const err = new Error('DNI invalido. Debe tener 8 digitos numericos.'); err.statusCode = 422; throw err;
    }

    // Calculate scoring
    const obligations = await creditoRepository.getActiveLoanObligations(clienteId);
    const currentObligations = Number(obligations._sum?.cuota_mensual || 0);
    const proyectedPayment = calculateFrenchPayment(montoSolicitado, 0.25, plazoMeses).monthlyPayment;
    const totalObligations = currentObligations + proyectedPayment;

    const scoring = calculateCreditScore({
      monthlyIncome: ingresoMensual,
      employmentMonths: antiguedadLaboral,
      creditHistory: 70, // default - would come from credit bureau
      debtIndex: (currentObligations / ingresoMensual) * 100,
    });

    const rdsResult = calculateRDS(ingresoMensual, totalObligations);
    const rutaAprobacion = getApprovalRoute(montoSolicitado);

    // Create solicitud
    const solicitud = await creditoRepository.createSolicitud({
      cliente_id: clienteId,
      producto_id: productoId,
      monto_solicitado: montoSolicitado,
      plazo_meses: plazoMeses,
      proposito,
      ingreso_mensual: ingresoMensual,
      empleador,
      antiguedad_laboral: antiguedadLaboral,
      estado: scoring.classification === 'BAJO' ? 'RECHAZADA' : 'PENDIENTE',
      ruta_aprobacion: scoring.classification === 'BAJO' ? null : rutaAprobacion,
      motivo_rechazo: scoring.classification === 'BAJO' ? `Scoring insuficiente: ${scoring.score}/100` : null,
    });

    // Save evaluation
    await creditoRepository.createEvaluacion({
      solicitud_id: solicitud.id,
      evaluador_id: usuarioId,
      ingreso_mensual: ingresoMensual,
      antiguedad_meses: antiguedadLaboral,
      historial_score: 70,
      indice_endeudamiento: (currentObligations / ingresoMensual) * 100,
      puntaje_total: scoring.score,
      clasificacion: scoring.classification,
      rds_porcentaje: rdsResult.rds,
      rds_clasificacion: rdsResult.classification,
      resultado: scoring.classification === 'BAJO' ? 'RECHAZADO' : rdsResult.classification === 'Rojo' ? 'OBSERVADO' : 'APROBADO',
    });

    // Notify applicant
    const notifMsg = scoring.classification === 'BAJO'
      ? `Su solicitud de credito por S/ ${montoSolicitado} fue rechazada automaticamente por scoring insuficiente (${scoring.score}/100).`
      : `Su solicitud de credito por S/ ${montoSolicitado} ha sido recibida y esta siendo evaluada. Ruta: ${rutaAprobacion}.`;

    await notificacionService.crear({
      usuarioId,
      tipo: 'CREDITO',
      titulo: scoring.classification === 'BAJO' ? 'Solicitud Rechazada' : 'Solicitud Recibida',
      mensaje: notifMsg,
      datos_extra: { solicitud_id: solicitud.id, scoring: scoring.classification, rds: rdsResult.classification },
    });

    return { solicitud, scoring, rds: rdsResult };
  }

  // ==============================
  // APROBACION / RECHAZO
  // ==============================
  async aprobar({ solicitudId, aprobadorId, aprobadorRoles, comentarios }) {
    const solicitud = await creditoRepository.findSolicitudById(solicitudId);
    if (!solicitud) {
      const err = new Error('Solicitud no encontrada.'); err.statusCode = 404; throw err;
    }
    if (solicitud.estado !== 'PENDIENTE' && solicitud.estado !== 'EN_REVISION') {
      const err = new Error(`Solicitud no puede ser aprobada en estado ${solicitud.estado}.`); err.statusCode = 422; throw err;
    }

    // Verify role has permission for this amount
    const rutaRequerida = solicitud.ruta_aprobacion;
    if (!aprobadorRoles.includes(rutaRequerida) && !aprobadorRoles.includes('ADMINISTRADOR')) {
      const err = new Error(`Se requiere rol ${rutaRequerida} para aprobar esta solicitud.`);
      err.statusCode = 403; throw err;
    }

    // If COMITE required, handle voting
    if (rutaRequerida === 'COMITE') {
      await creditoRepository.createComite({
        solicitud_id: solicitudId,
        votante_id: aprobadorId,
        voto: 'APROBAR',
        comentarios,
      });

      const votos = await creditoRepository.findComiteBySolicitudId(solicitudId);
      const aprobaciones = votos.filter(v => v.voto === 'APROBAR').length;

      if (aprobaciones < 2) {
        await creditoRepository.updateSolicitud(solicitudId, { estado: 'EN_REVISION', observaciones: `Voto de aprobacion registrado (${aprobaciones}/2 requeridos)` });
        return { message: 'Voto registrado. Se requieren mas aprobaciones del comite.' };
      }
    }

    await creditoRepository.updateSolicitud(solicitudId, {
      estado: 'APROBADA',
      aprobador_id: aprobadorId,
      observaciones: comentarios,
      fecha_aprobacion: new Date(),
    });

    // Notify client's user
    const clienteUsuario = await prisma.usuarios.findFirst({ where: { cliente_id: solicitud.cliente_id } });
    if (clienteUsuario) {
      await notificacionService.crear({
        usuarioId: clienteUsuario.id,
        tipo: 'CREDITO',
        titulo: 'Credito Aprobado',
        mensaje: `Su solicitud de credito por S/ ${Number(solicitud.monto_solicitado).toFixed(2)} ha sido APROBADA. Pronto sera desembolsado.`,
        datos_extra: { solicitud_id: solicitudId },
      });
    }

    await audit({ usuario_id: aprobadorId, accion: 'APROBAR_CREDITO', entidad: 'solicitudes_credito', entidad_id: solicitudId });
    return { message: 'Solicitud aprobada exitosamente.', solicitud_id: solicitudId };
  }

  async rechazar({ solicitudId, aprobadorId, aprobadorRoles, motivo }) {
    const solicitud = await creditoRepository.findSolicitudById(solicitudId);
    if (!solicitud) {
      const err = new Error('Solicitud no encontrada.'); err.statusCode = 404; throw err;
    }

    const rutaRequerida = solicitud.ruta_aprobacion;
    if (rutaRequerida && !aprobadorRoles.includes(rutaRequerida) && !aprobadorRoles.includes('ADMINISTRADOR')) {
      const err = new Error(`Se requiere rol ${rutaRequerida} para rechazar esta solicitud.`);
      err.statusCode = 403; throw err;
    }

    await creditoRepository.updateSolicitud(solicitudId, {
      estado: 'RECHAZADA',
      aprobador_id: aprobadorId,
      motivo_rechazo: motivo,
      fecha_aprobacion: new Date(),
    });

    const clienteUsuario = await prisma.usuarios.findFirst({ where: { cliente_id: solicitud.cliente_id } });
    if (clienteUsuario) {
      await notificacionService.crear({
        usuarioId: clienteUsuario.id,
        tipo: 'CREDITO',
        titulo: 'Solicitud Rechazada',
        mensaje: `Su solicitud de credito por S/ ${Number(solicitud.monto_solicitado).toFixed(2)} fue rechazada. Motivo: ${motivo}`,
        datos_extra: { solicitud_id: solicitudId },
      });
    }

    await audit({ usuario_id: aprobadorId, accion: 'RECHAZAR_CREDITO', entidad: 'solicitudes_credito', entidad_id: solicitudId, detalle: motivo });
    return { message: 'Solicitud rechazada.', solicitud_id: solicitudId };
  }

  // ==============================
  // DESEMBOLSO
  // ==============================
  async desembolsar({ solicitudId, cuentaDesembolsoId, usuarioId, usuarioRoles }) {
    const solicitud = await creditoRepository.findSolicitudById(solicitudId);
    if (!solicitud) {
      const err = new Error('Solicitud no encontrada.'); err.statusCode = 404; throw err;
    }
    if (solicitud.estado !== 'APROBADA') {
      const err = new Error(`No se puede desembolsar una solicitud en estado ${solicitud.estado}.`); err.statusCode = 422; throw err;
    }
    if (solicitud.creditos?.length > 0) {
      const err = new Error('Esta solicitud ya fue desembolsada.'); err.statusCode = 409; throw err;
    }

    const producto = solicitud.productos;
    const monto = Number(solicitud.monto_solicitado);
    const plazo = solicitud.plazo_meses;
    const tea = Number(producto.tasa_interes_tea);
    const seguroRate = Number(producto.tasa_seguro);

    const { monthlyPayment } = calculateFrenchPayment(monto, tea, plazo);

    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() + 1);
    const schedule = generateAmortizationSchedule(monto, tea, plazo, startDate, seguroRate);

    const cuenta = cuentaDesembolsoId ? await cuentaRepository.findById(cuentaDesembolsoId) : null;

    let credito;
    try {
      await prisma.$transaction(async (tx) => {
        // Create credit record
        credito = await creditoRepository.createCredito({
          solicitud_id: solicitudId,
          cliente_id: solicitud.cliente_id,
          producto_id: solicitud.producto_id,
          cuenta_desembolso_id: cuentaDesembolsoId || null,
          monto,
          plazo_meses: plazo,
          tea,
          cuota_mensual: monthlyPayment,
          saldo_capital: monto,
          estado: 'ACTIVO',
          fecha_desembolso: new Date(),
          fecha_primer_pago: new Date(startDate),
        }, tx);

        // Create schedule
        const cronograma = await creditoRepository.createCronograma(credito.id, tx);

        // Create installments
        const cuotasData = schedule.map((c) => ({
          ...c,
          cronograma_id: cronograma.id,
        }));
        await creditoRepository.createCuotas(cuotasData, tx);

        // Update solicitud state
        await creditoRepository.updateSolicitud(solicitudId, { estado: 'DESEMBOLSADA' });

        // Credit account if provided
        if (cuenta && cuenta.estado === 'ACTIVA') {
          const saldoAntes = Number(cuenta.saldo);
          await cuentaRepository.updateSaldo(cuentaDesembolsoId, saldoAntes + monto, saldoAntes + monto, tx);
          await movimientoRepository.create({
            cuenta_id: cuentaDesembolsoId,
            tipo: 'DESEMBOLSO',
            monto,
            saldo_anterior: saldoAntes,
            saldo_posterior: saldoAntes + monto,
            descripcion: `Desembolso credito ${credito.id}`,
            referencia: credito.id,
            canal: 'OFICINA',
            usuario_id: usuarioId,
          }, tx);
        }
      });

      // Notify
      const clienteUsuario = await prisma.usuarios.findFirst({ where: { cliente_id: solicitud.cliente_id } });
      if (clienteUsuario) {
        await notificacionService.crear({
          usuarioId: clienteUsuario.id,
          tipo: 'CREDITO',
          titulo: 'Credito Desembolsado',
          mensaje: `Su credito por S/ ${monto.toFixed(2)} ha sido desembolsado exitosamente. Cuota mensual: S/ ${monthlyPayment.toFixed(2)}.`,
          datos_extra: { credito_id: credito.id },
        });
      }

      await audit({ usuario_id: usuarioId, accion: 'DESEMBOLSO', entidad: 'creditos', entidad_id: credito.id, detalle: `S/ ${monto}` });
      return credito;
    } catch (err) {
      logger.error('Error en desembolso:', err);
      throw err;
    }
  }

  // ==============================
  // QUERIES
  // ==============================
  async getCreditosByCliente(clienteId) {
    return creditoRepository.findCreditosByClienteId(clienteId);
  }

  async getCreditoById(creditoId) {
    const credito = await creditoRepository.findCreditoById(creditoId);
    if (!credito) {
      const err = new Error('Credito no encontrado.'); err.statusCode = 404; throw err;
    }
    return credito;
  }

  async getCronograma(creditoId) {
    const credito = await creditoRepository.findCreditoById(creditoId);
    if (!credito) {
      const err = new Error('Credito no encontrado.'); err.statusCode = 404; throw err;
    }
    return credito.cronogramas;
  }

  async getSolicitudesParaAprobador(roles) {
    const results = [];
    for (const role of roles) {
      if (['ASESOR', 'JEFE_REGIONAL', 'RIESGOS', 'COMITE'].includes(role)) {
        const items = await creditoRepository.findSolicitudesByRuta(role);
        results.push(...items);
      }
    }
    return results;
  }
}

module.exports = new CreditoService();
