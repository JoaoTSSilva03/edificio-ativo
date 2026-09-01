const express = require('express');
const router = express.Router();
const { listarPorCondominio, listarPorFracao, emitir, registarPagamento } = require('../controllers/quotaController');
const auth = require('../middlewares/auth');
const adminOnly = require('../middlewares/adminOnly');

// GET /api/quotas/condominio/:condominioId - Listar quotas (admin)
router.get('/condominio/:condominioId', auth, adminOnly, listarPorCondominio);

// GET /api/quotas/fracao/:fracaoId - Listar quotas de uma fracção (admin ou condómino)
router.get('/fracao/:fracaoId', auth, listarPorFracao);

// POST /api/quotas/emitir/:condominioId - Emitir quotas mensais (admin)
router.post('/emitir/:condominioId', auth, adminOnly, emitir);

// PUT /api/quotas/:id/pagar - Registar pagamento (admin)
router.put('/:id/pagar', auth, adminOnly, registarPagamento);

module.exports = router;
