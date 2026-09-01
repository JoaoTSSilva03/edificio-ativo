const express = require('express');
const router = express.Router();
const { listar, criar, actualizar, eliminar, upload } = require('../controllers/despesaController');
const auth = require('../middlewares/auth');
const adminOnly = require('../middlewares/adminOnly');

router.use(auth, adminOnly);

// GET /api/despesas/condominio/:condominioId - Listar despesas
router.get('/condominio/:condominioId', listar);

// POST /api/despesas - Criar despesa (com upload de comprovativo)
router.post('/', upload.single('comprovativo'), criar);

// PUT /api/despesas/:id - Actualizar despesa
router.put('/:id', upload.single('comprovativo'), actualizar);

// DELETE /api/despesas/:id - Eliminar despesa
router.delete('/:id', eliminar);

module.exports = router;
