const bcrypt = require('bcryptjs');
const { Administrador, Condomino } = require('../models');
const generateToken = require('../utils/generateToken');

// ─── Registo de Administrador ───────────────────────────────────────────────

const registarAdmin = async (req, res, next) => {
  try {
    const { nome, email, password, telefone, nif } = req.body;

    // Validar campos obrigatórios
    if (!nome || !email || !password || !nif) {
      return res.status(400).json({
        erro: 'Os campos nome, email, password e NIF são obrigatórios.'
      });
    }

    // Validar tamanho da password
    if (password.length < 6) {
      return res.status(400).json({
        erro: 'A password deve ter pelo menos 6 caracteres.'
      });
    }

    // Verificar se o email já existe (admin ou condómino)
    const adminExistente = await Administrador.findOne({ where: { email } });
    const condominoExistente = await Condomino.findOne({ where: { email } });
    if (adminExistente || condominoExistente) {
      return res.status(409).json({
        erro: 'Este email já está registado.'
      });
    }

    // Gerar hash da password
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    // Criar o administrador
    const admin = await Administrador.create({
      nome,
      email,
      password_hash,
      telefone,
      nif
    });

    // Gerar token JWT
    const token = generateToken(admin.id, 'administrador', admin.email);

    res.status(201).json({
      mensagem: 'Administrador registado com sucesso.',
      token,
      utilizador: {
        id: admin.id,
        nome: admin.nome,
        email: admin.email,
        tipo: 'administrador'
      }
    });
  } catch (erro) {
    next(erro);
  }
};

// ─── Login (Administrador ou Condómino) ─────────────────────────────────────

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        erro: 'Email e password são obrigatórios.'
      });
    }

    // Procurar primeiro nos administradores
    let utilizador = await Administrador.findOne({ where: { email } });
    let tipo = 'administrador';

    // Se não encontrou, procurar nos condóminos
    if (!utilizador) {
      utilizador = await Condomino.findOne({ where: { email } });
      tipo = 'condomino';
    }

    // Se não encontrou em nenhum
    if (!utilizador) {
      return res.status(401).json({
        erro: 'Email ou password incorrectos.'
      });
    }

    // Verificar a password
    const passwordCorrecta = await bcrypt.compare(password, utilizador.password_hash);

    if (!passwordCorrecta) {
      return res.status(401).json({
        erro: 'Email ou password incorrectos.'
      });
    }

    // Gerar token JWT
    const token = generateToken(utilizador.id, tipo, utilizador.email);

    res.json({
      mensagem: 'Login efectuado com sucesso.',
      token,
      utilizador: {
        id: utilizador.id,
        nome: utilizador.nome,
        email: utilizador.email,
        tipo
      }
    });
  } catch (erro) {
    next(erro);
  }
};

// ─── Obter Perfil do Utilizador Autenticado ─────────────────────────────────

const perfil = async (req, res, next) => {
  try {
    const { id, tipo } = req.utilizador;

    let utilizador;
    if (tipo === 'administrador') {
      utilizador = await Administrador.findByPk(id, {
        attributes: { exclude: ['password_hash'] }
      });
    } else {
      utilizador = await Condomino.findByPk(id, {
        attributes: { exclude: ['password_hash'] }
      });
    }

    if (!utilizador) {
      return res.status(404).json({
        erro: 'Utilizador não encontrado.'
      });
    }

    res.json({ utilizador, tipo });
  } catch (erro) {
    next(erro);
  }
};

module.exports = { registarAdmin, login, perfil };
