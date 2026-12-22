const { Fracao, Condominio, Condomino } = require('../models');
const { podeVerCondomino } = require('../utils/acesso');

// ─── Listar fracções de um condomínio ───────────────────────────────────────

const listar = async (req, res, next) => {
  try {
    // Verificar que o condomínio pertence ao administrador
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
      include: [{
        model: Condomino,
        as: 'condomino',
        attributes: ['id', 'nome', 'email', 'telefone']
      }],
      order: [['designacao', 'ASC']]
    });

    // Calcular soma das permilagens
    const somaPermilagens = fracoes.reduce(
      (soma, f) => soma + parseFloat(f.permilagem || 0), 0
    );

    res.json({
      fracoes,
      soma_permilagens: Math.round(somaPermilagens * 1000) / 1000,
      permilagens_completas: Math.abs(somaPermilagens - 1000) < 0.01
    });
  } catch (erro) {
    next(erro);
  }
};

// ─── Criar fracção ──────────────────────────────────────────────────────────

const criar = async (req, res, next) => {
  try {
    const { condominio_id, condomino_id, designacao, tipologia, area_m2, permilagem } = req.body;

    // Verificar que o condomínio pertence ao administrador
    const condominio = await Condominio.findOne({
      where: {
        id: condominio_id,
        administrador_id: req.utilizador.id
      }
    });

    if (!condominio) {
      return res.status(404).json({
        erro: 'Condomínio não encontrado.'
      });
    }

    if (condomino_id && !await podeVerCondomino(req.utilizador.id, condomino_id)) {
      return res.status(404).json({ erro: 'Condómino não encontrado.' });
    }

    // Verificar se a soma das permilagens não excede 1000
    const fracoesExistentes = await Fracao.findAll({
      where: { condominio_id }
    });

    const somaActual = fracoesExistentes.reduce(
      (soma, f) => soma + parseFloat(f.permilagem || 0), 0
    );

    if (somaActual + parseFloat(permilagem) > 1000.001) {
      return res.status(400).json({
        erro: `A soma das permilagens excede 1000. Soma actual: ${somaActual}. Disponível: ${Math.round((1000 - somaActual) * 1000) / 1000}.`
      });
    }

    const fracao = await Fracao.create({
      condominio_id,
      condomino_id: condomino_id || null,
      designacao,
      tipologia,
      area_m2,
      permilagem
    });

    res.status(201).json({
      mensagem: 'Fracção criada com sucesso.',
      fracao
    });
  } catch (erro) {
    next(erro);
  }
};

// ─── Actualizar fracção ─────────────────────────────────────────────────────

const actualizar = async (req, res, next) => {
  try {
    const fracao = await Fracao.findByPk(req.params.id, {
      include: [{
        model: Condominio,
        as: 'condominio'
      }]
    });

    if (!fracao || fracao.condominio.administrador_id !== req.utilizador.id) {
      return res.status(404).json({
        erro: 'Fracção não encontrada.'
      });
    }

    const { condomino_id, designacao, tipologia, area_m2, permilagem } = req.body;

    if (condomino_id && !await podeVerCondomino(req.utilizador.id, condomino_id)) {
      return res.status(404).json({ erro: 'Condómino não encontrado.' });
    }

    // Se a permilagem mudou, verificar a soma
    if (permilagem && parseFloat(permilagem) !== parseFloat(fracao.permilagem)) {
      const outrasFracoes = await Fracao.findAll({
        where: { condominio_id: fracao.condominio_id }
      });

      const somaOutras = outrasFracoes
        .filter(f => f.id !== fracao.id)
        .reduce((soma, f) => soma + parseFloat(f.permilagem || 0), 0);

      if (somaOutras + parseFloat(permilagem) > 1000.001) {
        return res.status(400).json({
          erro: `A soma das permilagens excederia 1000. Disponível: ${Math.round((1000 - somaOutras) * 1000) / 1000}.`
        });
      }
    }

    await fracao.update({
      condomino_id: condomino_id !== undefined ? (condomino_id || null) : fracao.condomino_id,
      designacao: designacao || fracao.designacao,
      tipologia: tipologia || fracao.tipologia,
      area_m2: area_m2 !== undefined ? area_m2 : fracao.area_m2,
      permilagem: permilagem || fracao.permilagem
    });

    res.json({
      mensagem: 'Fracção actualizada com sucesso.',
      fracao
    });
  } catch (erro) {
    next(erro);
  }
};

// ─── Eliminar fracção ───────────────────────────────────────────────────────

const eliminar = async (req, res, next) => {
  try {
    const fracao = await Fracao.findByPk(req.params.id, {
      include: [{
        model: Condominio,
        as: 'condominio'
      }]
    });

    if (!fracao || fracao.condominio.administrador_id !== req.utilizador.id) {
      return res.status(404).json({
        erro: 'Fracção não encontrada.'
      });
    }

    await fracao.destroy();

    res.json({
      mensagem: 'Fracção eliminada com sucesso.'
    });
  } catch (erro) {
    next(erro);
  }
};

module.exports = { listar, criar, actualizar, eliminar };
