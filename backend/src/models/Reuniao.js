const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Reuniao = sequelize.define('Reuniao', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  condominio_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'condominios', key: 'id' }
  },
  titulo: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: { notEmpty: { msg: 'O título da reunião é obrigatório.' } }
  },
  data_reuniao: {
    type: DataTypes.DATE,
    allowNull: false
  },
  local: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: { notEmpty: { msg: 'O local da reunião é obrigatório.' } }
  },
  observacoes: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  estado: {
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: 'agendada',
    validate: {
      isIn: {
        args: [['agendada', 'realizada', 'cancelada']],
        msg: 'Estado inválido. Valores aceites: agendada, realizada, cancelada.'
      }
    }
  }
}, {
  tableName: 'reunioes',
  timestamps: true
});

module.exports = Reuniao;
