const express = require('express');
const router = express.Router();
const {
  listarPorCondominio, obter, criar, actualizar,
  registarActa, alterarEstado, eliminar, confirmarPresenca
} = require('../controllers/reuniaoController');
const auth = require('../middlewares/auth');
const adminOnly = require('../middlewares/adminOnly');
const condominoOnly = require('../middlewares/condominoOnly');

// GET /api/reunioes/condominio/:condominioId - Listar reuniões (admin e condómino)
router.get('/condominio/:condominioId', auth, listarPorCondominio);

// GET /api/reunioes/:id - Obter reunião por ID
router.get('/:id', auth, obter);

// POST /api/reunioes - Criar reunião (admin)
router.post('/', auth, adminOnly, criar);

// PUT /api/reunioes/:id - Actualizar reunião (admin)
router.put('/:id', auth, adminOnly, actualizar);

// PUT /api/reunioes/:id/acta - Registar acta (admin)
router.put('/:id/acta', auth, adminOnly, registarActa);

// PUT /api/reunioes/:id/estado - Alterar estado (admin)
router.put('/:id/estado', auth, adminOnly, alterarEstado);

// DELETE /api/reunioes/:id - Eliminar reunião (admin)
router.delete('/:id', auth, adminOnly, eliminar);

// POST /api/reunioes/:id/presenca - Confirmar/retirar presença (condómino)
router.post('/:id/presenca', auth, condominoOnly, confirmarPresenca);

module.exports = router;
