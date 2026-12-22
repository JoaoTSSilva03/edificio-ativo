// Middleware global que apanha todos os erros não tratados
// e devolve uma resposta padronizada em vez de crashar o servidor
const errorHandler = (erro, req, res, next) => {
  console.error('Erro:', erro);

  // Erros de validação do Sequelize
  if (erro.name === 'SequelizeValidationError') {
    const campos = {};
    erro.errors.forEach(e => {
      // Mapear o campo para uma mensagem legível
      const campo = e.path || 'geral';
      campos[campo] = e.message;
    });
    return res.status(400).json({
      erro: 'Erro de validação.',
      campos // { nome: "O nome é obrigatório.", nif: "O NIF deve ter 9 dígitos." }
    });
  }

  // Erros de unicidade do Sequelize (email ou NIF duplicado)
  if (erro.name === 'SequelizeUniqueConstraintError') {
    const campos = {};
    erro.errors.forEach(e => {
      const campo = e.path || 'geral';
      // Mensagens mais amigáveis para campos comuns
      const mensagens = {
        email: 'Este email já está registado.',
        nif: 'Este NIF já está registado.',
        nif_condominio: 'Este NIF de condomínio já está registado.'
      };
      campos[campo] = mensagens[campo] || e.message;
    });
    return res.status(409).json({
      erro: 'Registo duplicado.',
      campos
    });
  }

  // Erros de chave estrangeira do Sequelize
  if (erro.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(400).json({
      erro: 'Referência inválida. O registo associado não existe.',
      campos: { geral: 'Um dos registos referenciados não existe na base de dados.' }
    });
  }

  // Erro de tipo de dados (ex: texto num campo numérico)
  if (erro.name === 'SequelizeDatabaseError') {
    return res.status(400).json({
      erro: 'Dados inválidos.',
      campos: { geral: 'Verifique os dados introduzidos. Há campos com formato incorrecto.' }
    });
  }

  // Erros de upload (ex: ficheiro demasiado grande)
  if (erro.name === 'MulterError') {
    const mensagem = erro.code === 'LIMIT_FILE_SIZE'
      ? 'O ficheiro não pode ter mais de 5 MB.'
      : 'Erro no envio do ficheiro.';
    return res.status(400).json({ erro: mensagem, campos: { geral: mensagem } });
  }

  // Erro genérico: os detalhes internos ficam só no log do servidor
  const status = erro.statusCode || 500;
  const mensagem = status < 500 ? erro.message : 'Erro interno do servidor.';
  res.status(status).json({ erro: mensagem, campos: { geral: mensagem } });
};

module.exports = errorHandler;
