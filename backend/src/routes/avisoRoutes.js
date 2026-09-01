const express = require('express');
const router = express.Router();
const { listar, criar, actualizar, eliminar } = require('../controllers/avisoController');
const auth = require('../middlewares/auth');
const adminOnly = require('../middlewares/adminOnly');

// GET /api/avisos/condominio/:condominioId - Listar avisos (admin vê todos, condómino vê visíveis)
router.get('/condominio/:condominioId', auth, listar);

// POST /api/avisos - Criar aviso (admin)
router.post('/', auth, adminOnly, criar);

// PUT /api/avisos/:id - Actualizar aviso (admin)
router.put('/:id', auth, adminOnly, actualizar);

// DELETE /api/avisos/:id - Eliminar aviso (admin)
router.delete('/:id', auth, adminOnly, eliminar);

module.exports = router;
