const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Despesa = sequelize.define('Despesa', {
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
  descricao: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'A descrição da despesa é obrigatória.' }
    }
  },
  categoria: {
    type: DataTypes.STRING(50),
    allowNull: false,
    validate: {
      isIn: {
        args: [['manutencao', 'limpeza', 'seguros', 'electricidade', 'agua', 'gas', 'elevador', 'jardim', 'seguranca', 'outros']],
        msg: 'Categoria inválida.'
      }
    }
  },
  valor: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: { args: [0.01], msg: 'O valor da despesa deve ser superior a zero.' }
    }
  },
  data_despesa: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  comprovativo_url: {
    type: DataTypes.STRING(500),
    allowNull: true
  }
}, {
  tableName: 'despesas',
  timestamps: true
});

module.exports = Despesa;
