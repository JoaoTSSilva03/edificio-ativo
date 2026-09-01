const jwt = require('jsonwebtoken');

// Verifica se o pedido traz um token JWT válido
const auth = (req, res, next) => {
  try {
    // O token vem no cabeçalho Authorization: Bearer <token>
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        erro: 'Acesso negado. Token não fornecido.'
      });
    }

    const token = authHeader.split(' ')[1];

    // Verificar e descodificar o token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Adicionar os dados do utilizador ao objecto request
    // para que os controllers possam aceder
    req.utilizador = {
      id: decoded.id,
      tipo: decoded.tipo, // 'administrador' ou 'condomino'
      email: decoded.email
    };

    next();
  } catch (erro) {
    if (erro.name === 'TokenExpiredError') {
      return res.status(401).json({
        erro: 'Token expirado. Faça login novamente.'
      });
    }
    return res.status(401).json({
      erro: 'Token inválido.'
    });
  }
};

module.exports = auth;
