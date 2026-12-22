const { sequelize, Quota, Fracao, Condominio, Condomino } = require('../models');
const { podeVerCondominio } = require('../utils/acesso');
const calcularQuota = require('../utils/calcularQuota');
const { Op } = require('sequelize');

// ─── Listar quotas de um condomínio ─────────────────────────────────────────

const listarPorCondominio = async (req, res, next) => {
  try {
    const condominio = await Condominio.findOne({
      where: {
        id: req.params.condominioId,
        administrador_id: req.utilizador.id
      }
    });

    if (!condominio) {
      return res.status(404).json({
        erro: 'Condomínio não encontrado.'
      });
    }

    const fracoes = await Fracao.findAll({
      where: { condominio_id: req.params.condominioId },
      attributes: ['id']
    });
    const fracaoIds = fracoes.map(f => f.id);

    const quotas = await Quota.findAll({
      where: { fracao_id: { [Op.in]: fracaoIds } },
      include: [{
        model: Fracao,
        as: 'fracao',
        attributes: ['id', 'designacao', 'permilagem'],
        include: [{
          model: Condomino,
          as: 'condomino',
          attributes: ['id', 'nome']
        }]
      }],
      order: [['data_emissao', 'DESC']]
    });

    res.json(quotas);
  } catch (erro) {
    next(erro);
  }
};

// ─── Listar quotas de uma fracção (para o condómino) ────────────────────────

const listarPorFracao = async (req, res, next) => {
  try {
    const fracao = await Fracao.findByPk(req.params.fracaoId);
    const temAcesso = fracao && (req.utilizador.tipo === 'administrador'
      ? await podeVerCondominio(req.utilizador, fracao.condominio_id)
      : fracao.condomino_id === req.utilizador.id);

    if (!temAcesso) {
      return res.status(404).json({
        erro: 'Fracção não encontrada.'
      });
    }

    const quotas = await Quota.findAll({
      where: { fracao_id: req.params.fracaoId },
      order: [['data_emissao', 'DESC']]
    });

    res.json(quotas);
  } catch (erro) {
    next(erro);
  }
};

// ─── Emitir quotas mensais para todas as fracções de um condomínio ──────────

const emitir = async (req, res, next) => {
  try {
    const mes = Number(req.body.mes);
    const ano = Number(req.body.ano);

    if (!Number.isInteger(mes) || mes < 1 || mes > 12 ||
        !Number.isInteger(ano) || ano < 2000 || ano > 2100) {
      return res.status(400).json({
        erro: 'Indique um mês (1 a 12) e um ano válidos.'
      });
    }

    const condominio = await Condominio.findOne({
      where: {
        id: req.params.condominioId,
        administrador_id: req.utilizador.id
      }
    });

    if (!condominio) {
      return res.status(404).json({
        erro: 'Condomínio não encontrado.'
      });
    }

    if (parseFloat(condominio.valor_base_mensal) <= 0) {
      return res.status(400).json({
        erro: 'O valor base mensal do condomínio deve ser superior a zero. Actualize o condomínio primeiro.'
      });
    }

    // Obter todas as fracções do condomínio
    const fracoes = await Fracao.findAll({
      where: { condominio_id: condominio.id }
    });

    if (fracoes.length === 0) {
      return res.status(400).json({
        erro: 'O condomínio não tem fracções registadas.'
      });
    }

    // Verificar se já foram emitidas quotas para este mês
    const fracaoIds = fracoes.map(f => f.id);
    const dataEmissao = `${ano}-${String(mes).padStart(2, '0')}-01`;

    // Calcular data de vencimento (último dia do mês), em UTC para o fuso
    // horário do servidor não a recuar um dia
    const dataVencimentoStr = new Date(Date.UTC(ano, mes, 0)).toISOString().split('T')[0];

    // Tudo na mesma transacção: ou são emitidas todas as quotas ou nenhuma.
    // O bloqueio do condomínio impede duas emissões em simultâneo.
    const quotasCriadas = await sequelize.transaction(async (transaction) => {
      await Condominio.findByPk(condominio.id, { transaction, lock: transaction.LOCK.UPDATE });

      const quotaExistente = await Quota.findOne({
        where: {
          fracao_id: { [Op.in]: fracaoIds },
          data_emissao: dataEmissao
        },
        transaction
      });
      if (quotaExistente) return null;

      return Quota.bulkCreate(fracoes.map(fracao => ({
        fracao_id: fracao.id,
        valor: calcularQuota(condominio.valor_base_mensal, fracao.permilagem),
        data_emissao: dataEmissao,
        data_vencimento: dataVencimentoStr,
        estado: 'pendente'
      })), { transaction, validate: true });
    });

    if (!quotasCriadas) {
      return res.status(409).json({
        erro: `Já foram emitidas quotas para ${mes}/${ano} neste condomínio.`
      });
    }

    res.status(201).json({
      mensagem: `${quotasCriadas.length} quotas emitidas para ${mes}/${ano}.`,
      quotas: quotasCriadas
    });
  } catch (erro) {
    next(erro);
  }
};

// ─── Registar pagamento de uma quota ────────────────────────────────────────

const registarPagamento = async (req, res, next) => {
  try {
    const quota = await Quota.findByPk(req.params.id, {
      include: [{
        model: Fracao,
        as: 'fracao',
        include: [{
          model: Condominio,
          as: 'condominio'
        }]
      }]
    });

    if (!quota) {
      return res.status(404).json({
        erro: 'Quota não encontrada.'
      });
    }

    // Verificar que o condomínio pertence ao administrador
    if (quota.fracao.condominio.administrador_id !== req.utilizador.id) {
      return res.status(403).json({
        erro: 'Não tem permissão para esta operação.'
      });
    }

    if (quota.estado === 'paga') {
      return res.status(400).json({
        erro: 'Esta quota já foi paga.'
      });
    }

    const dataPagamento = req.body.data_pagamento || new Date().toISOString().split('T')[0];

    await quota.update({
      estado: 'paga',
      data_pagamento: dataPagamento
    });

    res.json({
      mensagem: 'Pagamento registado com sucesso.',
      quota
    });
  } catch (erro) {
    next(erro);
  }
};

module.exports = { listarPorCondominio, listarPorFracao, emitir, registarPagamento };
