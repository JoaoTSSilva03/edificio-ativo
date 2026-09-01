const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Quota = sequelize.define('Quota', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  fracao_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'fracoes',
      key: 'id'
    }
  },
  valor: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: { args: [0], msg: 'O valor da quota não pode ser negativo.' }
    }
  },
  data_emissao: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  data_vencimento: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  estado: {
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: 'pendente',
    validate: {
      isIn: {
        args: [['pendente', 'paga', 'em_atraso']],
        msg: 'Estado inválido. Valores aceites: pendente, paga, em_atraso.'
      }
    }
  },
  data_pagamento: {
    type: DataTypes.DATEONLY,
    allowNull: true
  }
}, {
  tableName: 'quotas',
  timestamps: true
});

module.exports = Quota;
