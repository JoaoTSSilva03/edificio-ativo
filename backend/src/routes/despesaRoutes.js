const express = require('express');
const router = express.Router();
const { listar, comprovativo, criar, actualizar, eliminar, upload } = require('../controllers/despesaController');
const auth = require('../middlewares/auth');
const adminOnly = require('../middlewares/adminOnly');

router.use(auth, adminOnly);

// GET /api/despesas/condominio/:condominioId - Listar despesas
router.get('/condominio/:condominioId', listar);

// GET /api/despesas/:id/comprovativo - Descarregar comprovativo
router.get('/:id/comprovativo', comprovativo);

// POST /api/despesas - Criar despesa (com upload de comprovativo)
router.post('/', upload.single('comprovativo'), criar);

// PUT /api/despesas/:id - Actualizar despesa
router.put('/:id', upload.single('comprovativo'), actualizar);

// DELETE /api/despesas/:id - Eliminar despesa
router.delete('/:id', eliminar);

module.exports = router;
