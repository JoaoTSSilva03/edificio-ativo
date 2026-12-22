const express = require('express');
const router = express.Router();
const { registarAdmin, login, perfil } = require('../controllers/authController');
const auth = require('../middlewares/auth');
const { rateLimit } = require('express-rate-limit');

// Limita tentativas falhadas para travar ataques à password
const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: { erro: 'Demasiadas tentativas. Tente novamente dentro de 15 minutos.' }
});

// POST /api/auth/register - Registar administrador
router.post('/register', registarAdmin);

// POST /api/auth/login - Login (admin ou condómino)
router.post('/login', limiteLogin, login);

// GET /api/auth/perfil - Obter perfil do utilizador autenticado
router.get('/perfil', auth, perfil);

module.exports = router;
