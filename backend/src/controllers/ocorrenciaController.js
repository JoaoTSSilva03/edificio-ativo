const { Ocorrencia, Condominio, Condomino, Fracao } = require('../models');
const { Op } = require('sequelize');

// ─── Listar ocorrências de um condomínio (admin) ────────────────────────────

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

    const ocorrencias = await Ocorrencia.findAll({
      where: { condominio_id: req.params.condominioId },
      include: [{
        model: Condomino,
        as: 'condomino',
        attributes: ['id', 'nome', 'email']
      }],
      order: [
        ['estado', 'ASC'],
        ['prioridade', 'DESC'],
        ['created_at', 'DESC']
      ]
    });

    res.json(ocorrencias);
  } catch (erro) {
    next(erro);
  }
};

// ─── Listar ocorrências do condómino autenticado ────────────────────────────

const listarMinhas = async (req, res, next) => {
  try {
    const ocorrencias = await Ocorrencia.findAll({
      where: { condomino_id: req.utilizador.id },
      include: [{
        model: Condominio,
        as: 'condominio',
        attributes: ['id', 'nome']
      }],
      order: [['created_at', 'DESC']]
    });

    res.json(ocorrencias);
  } catch (erro) {
    next(erro);
  }
};

// ─── Criar ocorrência (condómino) ───────────────────────────────────────────

const criar = async (req, res, next) => {
  try {
    const { condominio_id, titulo, descricao, prioridade } = req.body;

    if (!titulo || !descricao) {
      return res.status(400).json({
        erro: 'O título e a descrição são obrigatórios.'
      });
    }

    // Verificar que o condómino tem fracção neste condomínio
    const fracao = await Fracao.findOne({
      where: {
        condominio_id,
        condomino_id: req.utilizador.id
      }
    });

    if (!fracao) {
      return res.status(403).json({
        erro: 'Não tem fracções neste condomínio.'
      });
    }

    const ocorrencia = await Ocorrencia.create({
      condominio_id,
      condomino_id: req.utilizador.id,
      titulo,
      descricao,
      prioridade: prioridade || 'media',
      estado: 'aberta'
    });

    res.status(201).json({
      mensagem: 'Ocorrência reportada com sucesso.',
      ocorrencia
    });
  } catch (erro) {
    next(erro);
  }
};

// ─── Actualizar estado da ocorrência (admin) ────────────────────────────────

const actualizarEstado = async (req, res, next) => {
  try {
    const ocorrencia = await Ocorrencia.findByPk(req.params.id, {
      include: [{
        model: Condominio,
        as: 'condominio'
      }]
    });

    if (!ocorrencia || ocorrencia.condominio.administrador_id !== req.utilizador.id) {
      return res.status(404).json({
        erro: 'Ocorrência não encontrada.'
      });
    }

    const { estado } = req.body;

    // Validar progressão de estados (não se pode retroceder)
    const estadosOrdem = ['aberta', 'em_analise', 'resolvida'];
    const estadoActualIdx = estadosOrdem.indexOf(ocorrencia.estado);
    const novoEstadoIdx = estadosOrdem.indexOf(estado);

    if (novoEstadoIdx === -1) {
      return res.status(400).json({
        erro: 'Estado inválido. Valores aceites: aberta, em_analise, resolvida.'
      });
    }

    if (novoEstadoIdx <= estadoActualIdx) {
      return res.status(400).json({
        erro: `Não é possível alterar de "${ocorrencia.estado}" para "${estado}". O estado só pode progredir.`
      });
    }

    await ocorrencia.update({ estado });

    res.json({
      mensagem: `Estado actualizado para "${estado}".`,
      ocorrencia
    });
  } catch (erro) {
    next(erro);
  }
};

module.exports = { listarPorCondominio, listarMinhas, criar, actualizarEstado };
