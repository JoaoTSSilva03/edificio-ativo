const express = require('express');
const router = express.Router();
const { listar, criar, actualizar, eliminar } = require('../controllers/condominoController');
const { Fracao, Condominio, Quota, Condomino } = require('../models');
const auth = require('../middlewares/auth');
const adminOnly = require('../middlewares/adminOnly');

// ─── Rotas do condómino autenticado (portal) ────────────────────────────────

// GET /api/condominos/me/fracoes - Obter fracções do condómino autenticado
router.get('/me/fracoes', auth, async (req, res, next) => {
  try {
    if (req.utilizador.tipo !== 'condomino') {
      return res.status(403).json({ erro: 'Apenas condóminos podem aceder a este recurso.' });
    }

    const fracoes = await Fracao.findAll({
      where: { condomino_id: req.utilizador.id },
      include: [{
        model: Condominio,
        as: 'condominio',
        attributes: ['id', 'nome', 'morada', 'localidade']
      }, {
        model: Quota,
        as: 'quotas',
        order: [['data_emissao', 'DESC']]
      }],
      order: [['designacao', 'ASC']]
    });

    // Calcular resumo financeiro
    let totalPagas = 0;
    let totalPendentes = 0;
    let totalEmAtraso = 0;
    let valorEmDivida = 0;

    fracoes.forEach(f => {
      if (f.quotas) {
        f.quotas.forEach(q => {
          if (q.estado === 'paga') totalPagas++;
          else if (q.estado === 'pendente') {
            totalPendentes++;
            valorEmDivida += parseFloat(q.valor);
          }
          else if (q.estado === 'em_atraso') {
            totalEmAtraso++;
            valorEmDivida += parseFloat(q.valor);
          }
        });
      }
    });

    res.json({
      fracoes,
      resumo: {
        total_fracoes: fracoes.length,
        quotas_pagas: totalPagas,
        quotas_pendentes: totalPendentes,
        quotas_em_atraso: totalEmAtraso,
        valor_em_divida: Math.round(valorEmDivida * 100) / 100
      }
    });
  } catch (erro) {
    next(erro);
  }
});

// ─── Rotas de administração (requerem admin) ────────────────────────────────

router.use(auth, adminOnly);

// GET /api/condominos - Listar condóminos
router.get('/', listar);

// POST /api/condominos - Criar condómino
router.post('/', criar);

// PUT /api/condominos/:id - Actualizar condómino
router.put('/:id', actualizar);

// DELETE /api/condominos/:id - Eliminar condómino
router.delete('/:id', eliminar);

module.exports = router;
