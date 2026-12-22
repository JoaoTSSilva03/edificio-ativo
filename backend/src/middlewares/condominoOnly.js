// Verifica se o utilizador autenticado é um condómino
// Deve ser usado DEPOIS do middleware auth
const condominoOnly = (req, res, next) => {
  if (!req.utilizador || req.utilizador.tipo !== 'condomino') {
    return res.status(403).json({
      erro: 'Acesso restrito a condóminos.'
    });
  }
  next();
};

module.exports = condominoOnly;
