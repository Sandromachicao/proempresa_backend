const express = require('express');
const router = express.Router();
const cc = require('../controllers/creditoController');
const authenticate = require('../middlewares/authenticate');
const { authorize } = require('../middlewares/authorize');

// Simulation (public-ish)
router.post('/simular', authenticate, cc.simular);

// Client routes
router.post('/solicitar', authenticate, cc.crearSolicitud);
router.get('/mis-solicitudes', authenticate, authorize('CLIENTE'), cc.getMisSolicitudes);
router.get('/mis-creditos', authenticate, authorize('CLIENTE'), cc.getMisCreditos);
router.get('/:id/cronograma', authenticate, cc.getCronograma);

// Staff routes
router.get('/solicitudes/pendientes', authenticate, authorize('ASESOR', 'JEFE_REGIONAL', 'RIESGOS', 'COMITE', 'ADMINISTRADOR'), cc.getSolicitudesParaAprobador);
router.get('/solicitudes', authenticate, authorize('ASESOR', 'JEFE_REGIONAL', 'RIESGOS', 'COMITE', 'ADMINISTRADOR', 'GERENCIA'), cc.getAllSolicitudes);
router.get('/solicitudes/:id', authenticate, authorize('ASESOR', 'JEFE_REGIONAL', 'RIESGOS', 'COMITE', 'ADMINISTRADOR', 'GERENCIA', 'CLIENTE'), cc.getSolicitudById);
router.put('/solicitudes/:id/aprobar', authenticate, authorize('ASESOR', 'JEFE_REGIONAL', 'RIESGOS', 'COMITE', 'ADMINISTRADOR'), cc.aprobar);
router.put('/solicitudes/:id/rechazar', authenticate, authorize('ASESOR', 'JEFE_REGIONAL', 'RIESGOS', 'COMITE', 'ADMINISTRADOR'), cc.rechazar);
router.post('/solicitudes/:id/desembolsar', authenticate, authorize('ASESOR', 'JEFE_REGIONAL', 'RIESGOS', 'COMITE', 'ADMINISTRADOR'), cc.desembolsar);

router.get('/', authenticate, authorize('ASESOR', 'ADMINISTRADOR', 'JEFE_REGIONAL', 'RIESGOS', 'COMITE', 'GERENCIA', 'COBRANZA'), cc.getAllCreditos);
router.get('/:id', authenticate, cc.getCreditoById);

module.exports = router;
