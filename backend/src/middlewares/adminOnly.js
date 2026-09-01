// Verifica se o utilizador autenticado é um administrador
// Deve ser usado DEPOIS do middleware auth
const adminOnly = (req, res, next) => {
  if (!req.utilizador || req.utilizador.tipo !== 'administrador') {
    return res.status(403).json({
      erro: 'Acesso restrito a administradores.'
    });
  }
  next();
};

module.exports = adminOnly;
