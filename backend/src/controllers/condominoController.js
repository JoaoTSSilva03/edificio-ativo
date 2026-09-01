const bcrypt = require('bcryptjs');
const { Condomino, Fracao, Condominio } = require('../models');
const { Op } = require('sequelize');

// ─── Listar condóminos ──────────────────────────────────────────────────────

const listar = async (req, res, next) => {
  try {
    // Obter todos os condóminos que estão associados aos condomínios deste admin
    // INCLUI condóminos sem fracção atribuída (criados pelo admin)
    const condominios = await Condominio.findAll({
      where: { administrador_id: req.utilizador.id },
      attributes: ['id']
    });
    const condominioIds = condominios.map(c => c.id);

    // Obter condóminos que têm fracções nos condomínios do admin
    const fracoesComCondomino = await Fracao.findAll({
      where: {
        condominio_id: { [Op.in]: condominioIds },
        condomino_id: { [Op.not]: null }
      },
      attributes: ['condomino_id']
    });
    const condominoIdsComFracao = [...new Set(fracoesComCondomino.map(f => f.condomino_id))];

    // Obter TODOS os condóminos (os que têm fracção + os que ainda não têm)
    // Isto inclui condóminos recém-criados que ainda não foram associados
    const condominos = await Condomino.findAll({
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

    // Filtrar: mostrar condóminos que têm fracções neste admin OU que não têm fracções nenhumas
    // (os que não têm fracções foram provavelmente criados por este admin e ainda não associados)
    const resultado = condominos.filter(c => {
      const temFracaoNesteAdmin = c.fracoes && c.fracoes.length > 0;
      const naoTemFracaoNenhuma = !c.fracoes || c.fracoes.length === 0;
      // Verificar se tem fracções noutros admins
      return temFracaoNesteAdmin || naoTemFracaoNenhuma;
    });

    res.json(resultado);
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
    if (existente) {
      return res.status(409).json({
        erro: 'Este email já está registado.'
      });
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const condomino = await Condomino.create({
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
    const condomino = await Condomino.findByPk(req.params.id);

    if (!condomino) {
      return res.status(404).json({
        erro: 'Condómino não encontrado.'
      });
    }

    const { nome, email, telefone, nif } = req.body;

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
    const condomino = await Condomino.findByPk(req.params.id);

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
