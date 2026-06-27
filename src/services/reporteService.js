const reporteRepository = require('../repositories/reporteRepository');
const recuperacionService = require('./recuperacionService');

class ReporteService {
  async getDashboardEjecutivo() {
    const [kpis, mora, solicitudes] = await Promise.all([
      reporteRepository.getKpisDashboard(),
      recuperacionService.getKpisMora(),
      reporteRepository.getSolicitudesPorEstado(),
    ]);

    return { kpis, mora, solicitudes };
  }

  async getReporteMora() {
    return recuperacionService.getKpisMora();
  }

  async getReporteDesembolsos({ desde, hasta }) {
    const data = await reporteRepository.getDesembolsosPeriodo(desde, hasta);
    const total = data.reduce((sum, d) => sum + Number(d._sum?.monto || 0), 0);
    return {
      periodo: { desde, hasta },
      total_desembolsado: total,
      cantidad_creditos: data.reduce((sum, d) => sum + d._count.id, 0),
      detalle_diario: data.map((d) => ({
        fecha: d.fecha_desembolso,
        cantidad: d._count.id,
        monto: Number(d._sum.monto || 0),
      })),
    };
  }

  async getCarteraSummary() {
    const { total, activos, mora } = await reporteRepository.getCarteraSummary();
    const totalMonto = Number(total._sum?.saldo_capital || 0);
    const moraMonto = Number(mora._sum?.saldo_capital || 0);
    const tasaMora = totalMonto > 0 ? Math.round((moraMonto / totalMonto) * 10000) / 100 : 0;

    return {
      cartera_total: totalMonto,
      creditos_total: total._count.id,
      cartera_vigente: Number(activos._sum?.saldo_capital || 0),
      cartera_mora: moraMonto,
      creditos_mora: mora._count.id,
      tasa_mora: tasaMora,
    };
  }
}

module.exports = new ReporteService();
