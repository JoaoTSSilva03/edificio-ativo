const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const PontoOrdemTrabalhos = sequelize.define('PontoOrdemTrabalhos', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  reuniao_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'reunioes', key: 'id' }
  },
  numero: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  descricao: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: { notEmpty: { msg: 'A descrição do ponto é obrigatória.' } }
  },
  decisao: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'pontos_ordem_trabalhos',
  timestamps: true
});

module.exports = PontoOrdemTrabalhos;
