const express = require('express');
const router = express.Router();
const nc = require('../controllers/notificacionController');
const authenticate = require('../middlewares/authenticate');

router.get('/', authenticate, nc.getMisNotificaciones);
router.get('/count', authenticate, nc.countNoLeidas);
router.put('/leer-todas', authenticate, nc.marcarTodasLeidas);
router.put('/:id/leer', authenticate, nc.marcarLeida);

module.exports = router;
