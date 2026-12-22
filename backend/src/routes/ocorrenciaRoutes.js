const express = require('express');
const router = express.Router();
const { listarPorCondominio, listarMinhas, criar, actualizarEstado } = require('../controllers/ocorrenciaController');
const auth = require('../middlewares/auth');
const adminOnly = require('../middlewares/adminOnly');
const condominoOnly = require('../middlewares/condominoOnly');

// GET /api/ocorrencias/condominio/:condominioId - Listar ocorrências (admin)
router.get('/condominio/:condominioId', auth, adminOnly, listarPorCondominio);

// GET /api/ocorrencias/minhas - Listar ocorrências do condómino autenticado
router.get('/minhas', auth, condominoOnly, listarMinhas);

// POST /api/ocorrencias - Criar ocorrência (condómino)
router.post('/', auth, condominoOnly, criar);

// PUT /api/ocorrencias/:id/estado - Actualizar estado (admin)
router.put('/:id/estado', auth, adminOnly, actualizarEstado);

module.exports = router;
