const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const PresencaReuniao = sequelize.define('PresencaReuniao', {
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
  condomino_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'condominos', key: 'id' }
  },
  confirmado: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  }
}, {
  tableName: 'presencas_reunioes',
  timestamps: true,
  indexes: [
    { unique: true, fields: ['reuniao_id', 'condomino_id'] }
  ]
});

module.exports = PresencaReuniao;
