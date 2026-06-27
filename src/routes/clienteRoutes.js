const express = require('express');
const router = express.Router();
const cc = require('../controllers/clienteController');
const authenticate = require('../middlewares/authenticate');
const { authorize } = require('../middlewares/authorize');

// Public client operations (for authenticated clients)
router.get('/me', authenticate, authorize('CLIENTE'), cc.getMyProfile);

// Staff routes
router.get('/', authenticate, authorize('ASESOR', 'ADMINISTRADOR', 'JEFE_REGIONAL', 'RIESGOS', 'COMITE', 'GERENCIA', 'COBRANZA'), cc.getAll);
router.get('/:id', authenticate, authorize('ASESOR', 'ADMINISTRADOR', 'JEFE_REGIONAL', 'RIESGOS', 'COMITE', 'GERENCIA', 'COBRANZA'), cc.getById);
router.post('/', authenticate, authorize('ASESOR', 'ADMINISTRADOR'), cc.create);
router.put('/:id', authenticate, authorize('ASESOR', 'ADMINISTRADOR'), cc.update);
router.put('/:id/bloquear', authenticate, authorize('ADMINISTRADOR'), cc.block);
router.put('/:id/desbloquear', authenticate, authorize('ADMINISTRADOR'), cc.unblock);

module.exports = router;
