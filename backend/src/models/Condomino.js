const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Condomino = sequelize.define('Condomino', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  // Administrador que registou o condómino
  administrador_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'administradores',
      key: 'id'
    }
  },
  nome: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'O nome é obrigatório.' }
    }
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: { msg: 'Este email já está registado.' },
    validate: {
      isEmail: { msg: 'O email deve ter um formato válido.' }
    }
  },
  password_hash: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  telefone: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  nif: {
    type: DataTypes.STRING(9),
    allowNull: false,
    unique: { msg: 'Este NIF já está registado.' },
    validate: {
      len: { args: [9, 9], msg: 'O NIF deve ter exactamente 9 dígitos.' },
      isNumeric: { msg: 'O NIF deve conter apenas números.' }
    }
  }
}, {
  tableName: 'condominos',
  timestamps: true
});

module.exports = Condomino;
