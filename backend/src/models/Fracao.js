const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Fracao = sequelize.define('Fracao', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  condominio_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'condominios',
      key: 'id'
    }
  },
  condomino_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'condominos',
      key: 'id'
    }
  },
  designacao: {
    type: DataTypes.STRING(50),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'A designação da fracção é obrigatória.' }
    }
  },
  tipologia: {
    type: DataTypes.STRING(50),
    allowNull: false,
    validate: {
      isIn: {
        args: [['apartamento', 'loja', 'garagem', 'arrecadação', 'escritório', 'outro']],
        msg: 'Tipologia inválida.'
      }
    }
  },
  area_m2: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    validate: {
      min: { args: [0], msg: 'A área não pode ser negativa.' }
    }
  },
  permilagem: {
    type: DataTypes.DECIMAL(6, 3),
    allowNull: false,
    validate: {
      min: { args: [0.001], msg: 'A permilagem deve ser superior a zero.' },
      max: { args: [1000], msg: 'A permilagem não pode exceder 1000.' }
    }
  }
}, {
  tableName: 'fracoes',
  timestamps: true
});

module.exports = Fracao;
