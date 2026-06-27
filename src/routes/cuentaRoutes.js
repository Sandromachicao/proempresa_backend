const express = require('express');
const router = express.Router();
const cc = require('../controllers/cuentaController');
const authenticate = require('../middlewares/authenticate');
const { authorize } = require('../middlewares/authorize');

// Client self-service
router.get('/mis-cuentas', authenticate, authorize('CLIENTE'), cc.getMisCuentas);
router.get('/:id/movimientos', authenticate, cc.getMovimientos);
router.get('/:id/estado-cuenta', authenticate, cc.getEstadoCuenta);
router.post('/:id/depositar', authenticate, cc.depositar);
router.post('/:id/retirar', authenticate, cc.retirar);
router.post('/:id/transferir', authenticate, cc.transferir);
router.get('/:id', authenticate, cc.getCuentaById);

// Staff
router.get('/', authenticate, authorize('ASESOR', 'ADMINISTRADOR', 'JEFE_REGIONAL', 'GERENCIA'), cc.getAllAdmin);
router.post('/', authenticate, authorize('ASESOR', 'ADMINISTRADOR'), cc.openCuenta);

module.exports = router;
