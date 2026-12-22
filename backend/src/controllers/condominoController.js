const bcrypt = require('bcryptjs');
const { Administrador, Condomino, Fracao, Condominio } = require('../models');
const { Op } = require('sequelize');
const { filtroCondominosVisiveis } = require('../utils/acesso');

// ─── Listar condóminos ──────────────────────────────────────────────────────

const listar = async (req, res, next) => {
  try {
    // Condóminos registados por este admin ou com fracções nos seus condomínios
    const condominios = await Condominio.findAll({
      where: { administrador_id: req.utilizador.id },
      attributes: ['id']
    });
    const condominioIds = condominios.map(c => c.id);

    const condominos = await Condomino.findAll({
      where: await filtroCondominosVisiveis(req.utilizador.id),
      attributes: { exclude: ['password_hash'] },
      include: [{
        model: Fracao,
        as: 'fracoes',
        required: false,
        where: { condominio_id: { [Op.in]: condominioIds } },
        attributes: ['id', 'designacao', 'condominio_id', 'permilagem'],
        include: [{
          model: Condominio,
          as: 'condominio',
          attributes: ['id', 'nome']
        }]
      }],
      order: [['nome', 'ASC']]
    });

    res.json(condominos);
  } catch (erro) {
    next(erro);
  }
};

// ─── Criar condómino ────────────────────────────────────────────────────────

const criar = async (req, res, next) => {
  try {
    const { nome, email, password, telefone, nif } = req.body;

    if (!nome || !email || !password || !nif) {
      return res.status(400).json({
        erro: 'Os campos nome, email, password e NIF são obrigatórios.'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        erro: 'A password deve ter pelo menos 6 caracteres.'
      });
    }

    // Verificar se o email já existe
    const existente = await Condomino.findOne({ where: { email } });
    const adminExistente = await Administrador.findOne({ where: { email } });
    if (existente || adminExistente) {
      return res.status(409).json({
        erro: 'Este email já está registado.'
      });
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const condomino = await Condomino.create({
      administrador_id: req.utilizador.id,
      nome,
      email,
      password_hash,
      telefone,
      nif
    });

    // Não devolver a password_hash
    const resultado = condomino.toJSON();
    delete resultado.password_hash;

    res.status(201).json({
      mensagem: 'Condómino criado com sucesso.',
      condomino: resultado
    });
  } catch (erro) {
    next(erro);
  }
};

// ─── Actualizar condómino ───────────────────────────────────────────────────

const actualizar = async (req, res, next) => {
  try {
    const condomino = await Condomino.findOne({
      where: { id: req.params.id, administrador_id: req.utilizador.id }
    });

    if (!condomino) {
      return res.status(404).json({
        erro: 'Condómino não encontrado.'
      });
    }

    const { nome, email, telefone, nif } = req.body;

    // O login procura primeiro nos administradores: o email não pode repetir-se
    if (email && await Administrador.findOne({ where: { email } })) {
      return res.status(409).json({
        erro: 'Este email já está registado.'
      });
    }

    await condomino.update({
      nome: nome || condomino.nome,
      email: email || condomino.email,
      telefone: telefone !== undefined ? telefone : condomino.telefone,
      nif: nif || condomino.nif
    });

    const resultado = condomino.toJSON();
    delete resultado.password_hash;

    res.json({
      mensagem: 'Condómino actualizado com sucesso.',
      condomino: resultado
    });
  } catch (erro) {
    next(erro);
  }
};

// ─── Eliminar condómino ─────────────────────────────────────────────────────

const eliminar = async (req, res, next) => {
  try {
    const condomino = await Condomino.findOne({
      where: { id: req.params.id, administrador_id: req.utilizador.id }
    });

    if (!condomino) {
      return res.status(404).json({
        erro: 'Condómino não encontrado.'
      });
    }

    // Desassociar fracções (não apagar, apenas remover o condomino_id)
    await Fracao.update(
      { condomino_id: null },
      { where: { condomino_id: condomino.id } }
    );

    await condomino.destroy();

    res.json({
      mensagem: 'Condómino eliminado com sucesso.'
    });
  } catch (erro) {
    next(erro);
  }
};

module.exports = { listar, criar, actualizar, eliminar };
