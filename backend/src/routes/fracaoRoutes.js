const express = require('express');
const router = express.Router();
const { listar, criar, actualizar, eliminar } = require('../controllers/fracaoController');
const auth = require('../middlewares/auth');
const adminOnly = require('../middlewares/adminOnly');

router.use(auth, adminOnly);

// GET /api/fracoes/condominio/:condominioId - Listar fracções de um condomínio
router.get('/condominio/:condominioId', listar);

// POST /api/fracoes - Criar fracção
router.post('/', criar);

// PUT /api/fracoes/:id - Actualizar fracção
router.put('/:id', actualizar);

// DELETE /api/fracoes/:id - Eliminar fracção
router.delete('/:id', eliminar);

module.exports = router;
