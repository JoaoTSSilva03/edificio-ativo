const express = require('express');
const router = express.Router();
const { registarAdmin, login, perfil } = require('../controllers/authController');
const auth = require('../middlewares/auth');

// POST /api/auth/register - Registar administrador
router.post('/register', registarAdmin);

// POST /api/auth/login - Login (admin ou condómino)
router.post('/login', login);

// GET /api/auth/perfil - Obter perfil do utilizador autenticado
router.get('/perfil', auth, perfil);

module.exports = router;
