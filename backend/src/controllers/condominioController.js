const { Condominio, Fracao, Condomino } = require('../models');

// ─── Listar condomínios do administrador ────────────────────────────────────

const listar = async (req, res, next) => {
  try {
    const condominios = await Condominio.findAll({
      where: { administrador_id: req.utilizador.id },
      include: [{
        model: Fracao,
        as: 'fracoes',
        attributes: ['id', 'designacao', 'permilagem']
      }],
      order: [['nome', 'ASC']]
    });

    res.json(condominios);
  } catch (erro) {
    next(erro);
  }
};

// ─── Obter um condomínio por ID ─────────────────────────────────────────────

const obter = async (req, res, next) => {
  try {
    const condominio = await Condominio.findOne({
      where: {
        id: req.params.id,
        administrador_id: req.utilizador.id
      },
      include: [{
        model: Fracao,
        as: 'fracoes',
        include: [{
          model: Condomino,
          as: 'condomino',
          attributes: ['id', 'nome', 'email', 'telefone']
        }]
      }]
    });

    if (!condominio) {
      return res.status(404).json({
        erro: 'Condomínio não encontrado.'
      });
    }

    res.json(condominio);
  } catch (erro) {
    next(erro);
  }
};

// ─── Criar condomínio ───────────────────────────────────────────────────────

const criar = async (req, res, next) => {
  try {
    const {
      nome, morada, codigo_postal, localidade,
      nif_condominio, iban, valor_base_mensal, fundo_reserva_perc
    } = req.body;

    const condominio = await Condominio.create({
      administrador_id: req.utilizador.id,
      nome,
      morada,
      codigo_postal,
      localidade,
      nif_condominio,
      iban,
      valor_base_mensal: valor_base_mensal || 0,
      fundo_reserva_perc: fundo_reserva_perc || 10
    });

    res.status(201).json({
      mensagem: 'Condomínio criado com sucesso.',
      condominio
    });
  } catch (erro) {
    next(erro);
  }
};

// ─── Actualizar condomínio ──────────────────────────────────────────────────

const actualizar = async (req, res, next) => {
  try {
    const condominio = await Condominio.findOne({
      where: {
        id: req.params.id,
        administrador_id: req.utilizador.id
      }
    });

    if (!condominio) {
      return res.status(404).json({
        erro: 'Condomínio não encontrado.'
      });
    }

    const {
      nome, morada, codigo_postal, localidade,
      nif_condominio, iban, valor_base_mensal, fundo_reserva_perc
    } = req.body;

    await condominio.update({
      nome: nome || condominio.nome,
      morada: morada || condominio.morada,
      codigo_postal: codigo_postal || condominio.codigo_postal,
      localidade: localidade || condominio.localidade,
      nif_condominio: nif_condominio || condominio.nif_condominio,
      iban: iban !== undefined ? iban : condominio.iban,
      valor_base_mensal: valor_base_mensal !== undefined ? valor_base_mensal : condominio.valor_base_mensal,
      fundo_reserva_perc: fundo_reserva_perc !== undefined ? fundo_reserva_perc : condominio.fundo_reserva_perc
    });

    res.json({
      mensagem: 'Condomínio actualizado com sucesso.',
      condominio
    });
  } catch (erro) {
    next(erro);
  }
};

// ─── Eliminar condomínio ────────────────────────────────────────────────────

const eliminar = async (req, res, next) => {
  try {
    const condominio = await Condominio.findOne({
      where: {
        id: req.params.id,
        administrador_id: req.utilizador.id
      }
    });

    if (!condominio) {
      return res.status(404).json({
        erro: 'Condomínio não encontrado.'
      });
    }

    await condominio.destroy();

    res.json({
      mensagem: 'Condomínio eliminado com sucesso.'
    });
  } catch (erro) {
    next(erro);
  }
};

module.exports = { listar, obter, criar, actualizar, eliminar };
