const jwt = require('jsonwebtoken');

// Gera um token JWT com os dados do utilizador
// tipo pode ser 'administrador' ou 'condomino'
const generateToken = (id, tipo, email) => {
  return jwt.sign(
    { id, tipo, email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

module.exports = generateToken;
