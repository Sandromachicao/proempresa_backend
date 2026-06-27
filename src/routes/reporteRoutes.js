const express = require('express');
const router = express.Router();
const rc = require('../controllers/reporteController');
const authenticate = require('../middlewares/authenticate');
const { authorize } = require('../middlewares/authorize');

router.get('/dashboard', authenticate, authorize('GERENCIA', 'ADMINISTRADOR'), rc.getDashboard);
router.get('/mora', authenticate, authorize('GERENCIA', 'ADMINISTRADOR', 'RIESGOS', 'COBRANZA', 'JEFE_REGIONAL'), rc.getReporteMora);
router.get('/desembolsos', authenticate, authorize('GERENCIA', 'ADMINISTRADOR', 'JEFE_REGIONAL'), rc.getReporteDesembolsos);
router.get('/cartera', authenticate, authorize('GERENCIA', 'ADMINISTRADOR', 'RIESGOS', 'JEFE_REGIONAL'), rc.getCartera);

module.exports = router;
