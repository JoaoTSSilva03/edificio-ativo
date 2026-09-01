const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Ocorrencia = sequelize.define('Ocorrencia', {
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
    allowNull: false,
    references: {
      model: 'condominos',
      key: 'id'
    }
  },
  titulo: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'O título da ocorrência é obrigatório.' }
    }
  },
  descricao: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      notEmpty: { msg: 'A descrição da ocorrência é obrigatória.' }
    }
  },
  estado: {
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: 'aberta',
    validate: {
      isIn: {
        args: [['aberta', 'em_analise', 'resolvida']],
        msg: 'Estado inválido. Valores aceites: aberta, em_analise, resolvida.'
      }
    }
  },
  prioridade: {
    type: DataTypes.STRING(10),
    allowNull: false,
    defaultValue: 'media',
    validate: {
      isIn: {
        args: [['baixa', 'media', 'alta']],
        msg: 'Prioridade inválida. Valores aceites: baixa, media, alta.'
      }
    }
  }
}, {
  tableName: 'ocorrencias',
  timestamps: true
});

module.exports = Ocorrencia;
