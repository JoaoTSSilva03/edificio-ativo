const express = require('express');
const router = express.Router();
const { gerarRecibo } = require('../controllers/reciboController');
const auth = require('../middlewares/auth');

// GET /api/recibos/:id - Gerar e descarregar recibo em PDF
// Acessível por admin e condómino (com verificação de permissão no controller)
router.get('/:id', auth, gerarRecibo);

module.exports = router;
