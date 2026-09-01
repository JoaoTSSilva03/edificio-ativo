const express = require('express');
const router = express.Router();
const { listar, obter, criar, actualizar, eliminar } = require('../controllers/condominioController');
const { Condominio, Fracao, Quota, Despesa, Ocorrencia, Condomino } = require('../models');
const { Op } = require('sequelize');
const sequelize = require('../config/database');
const auth = require('../middlewares/auth');
const adminOnly = require('../middlewares/adminOnly');

router.use(auth, adminOnly);

// GET /api/condominios/resumo - Resumo financeiro global do administrador
router.get('/resumo', async (req, res, next) => {
  try {
    const condominios = await Condominio.findAll({
      where: { administrador_id: req.utilizador.id },
      attributes: ['id', 'nome']
    });
    const condominioIds = condominios.map(c => c.id);

    if (condominioIds.length === 0) {
      return res.json({
        total_condominios: 0,
        total_fracoes: 0,
        total_condominos: 0,
        receitas_cobradas: 0,
        receitas_pendentes: 0,
        total_despesas: 0,
        saldo: 0,
        quotas_por_estado: { paga: 0, pendente: 0, em_atraso: 0 },
        despesas_por_categoria: {},
        ocorrencias_abertas: 0
      });
    }

    // Fracções e condóminos
    const fracoes = await Fracao.findAll({
      where: { condominio_id: { [Op.in]: condominioIds } }
    });
    const fracaoIds = fracoes.map(f => f.id);
    const condominoIds = [...new Set(fracoes.filter(f => f.condomino_id).map(f => f.condomino_id))];

    // Quotas
    const quotas = fracaoIds.length > 0 ? await Quota.findAll({
      where: { fracao_id: { [Op.in]: fracaoIds } }
    }) : [];

    let receitasCobradas = 0;
    let receitasPendentes = 0;
    const quotasPorEstado = { paga: 0, pendente: 0, em_atraso: 0 };

    quotas.forEach(q => {
      const valor = parseFloat(q.valor);
      if (q.estado === 'paga') {
        receitasCobradas += valor;
        quotasPorEstado.paga++;
      } else if (q.estado === 'pendente') {
        receitasPendentes += valor;
        quotasPorEstado.pendente++;
      } else if (q.estado === 'em_atraso') {
        receitasPendentes += valor;
        quotasPorEstado.em_atraso++;
      }
    });

    // Despesas
    const despesas = await Despesa.findAll({
      where: { condominio_id: { [Op.in]: condominioIds } }
    });

    let totalDespesas = 0;
    const despesasPorCategoria = {};

    despesas.forEach(d => {
      const valor = parseFloat(d.valor);
      totalDespesas += valor;
      if (!despesasPorCategoria[d.categoria]) {
        despesasPorCategoria[d.categoria] = 0;
      }
      despesasPorCategoria[d.categoria] += valor;
    });

    // Ocorrências abertas
    const ocorrenciasAbertas = await Ocorrencia.count({
      where: {
        condominio_id: { [Op.in]: condominioIds },
        estado: { [Op.ne]: 'resolvida' }
      }
    });

    res.json({
      total_condominios: condominios.length,
      total_fracoes: fracoes.length,
      total_condominos: condominoIds.length,
      receitas_cobradas: Math.round(receitasCobradas * 100) / 100,
      receitas_pendentes: Math.round(receitasPendentes * 100) / 100,
      total_despesas: Math.round(totalDespesas * 100) / 100,
      saldo: Math.round((receitasCobradas - totalDespesas) * 100) / 100,
      quotas_por_estado: quotasPorEstado,
      despesas_por_categoria: despesasPorCategoria,
      ocorrencias_abertas: ocorrenciasAbertas
    });
  } catch (erro) {
    next(erro);
  }
});

// CRUD normal
router.get('/', listar);
router.get('/:id', obter);
router.post('/', criar);
router.put('/:id', actualizar);
router.delete('/:id', eliminar);

module.exports = router;
