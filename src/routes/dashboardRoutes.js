const express = require('express');
const router = express.Router();
const { getClienteDashboard } = require('../controllers/dashboardController');
const authenticate = require('../middlewares/authenticate');
const { authorize } = require('../middlewares/authorize');

router.get('/cliente', authenticate, authorize('CLIENTE'), getClienteDashboard);

module.exports = router;
