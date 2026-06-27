const express = require('express');
const router = express.Router();
const rc = require('../controllers/recuperacionController');
const authenticate = require('../middlewares/authenticate');
const { authorize } = require('../middlewares/authorize');

router.get('/mora/kpis', authenticate, authorize('COBRANZA', 'GERENCIA', 'ADMINISTRADOR', 'JEFE_REGIONAL', 'RIESGOS'), rc.getKpisMora);
router.get('/mora/cartera', authenticate, authorize('COBRANZA', 'GERENCIA', 'ADMINISTRADOR', 'JEFE_REGIONAL'), rc.getCarteraMora);
router.post('/mora/procesar', authenticate, authorize('ADMINISTRADOR'), rc.procesarMoraManual);

router.post('/creditos/:creditoId/gestiones', authenticate, authorize('COBRANZA', 'ADMINISTRADOR'), rc.registrarGestion);
router.get('/creditos/:creditoId/gestiones', authenticate, authorize('COBRANZA', 'ADMINISTRADOR', 'GERENCIA', 'JEFE_REGIONAL'), rc.getHistorialGestiones);
router.get('/creditos/:creditoId/bandas', authenticate, authorize('COBRANZA', 'ADMINISTRADOR', 'GERENCIA'), rc.getHistorialBandas);

module.exports = router;
