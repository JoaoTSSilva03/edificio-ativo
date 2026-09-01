const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Aviso = sequelize.define('Aviso', {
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
  titulo: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'O título do aviso é obrigatório.' }
    }
  },
  conteudo: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      notEmpty: { msg: 'O conteúdo do aviso é obrigatório.' }
    }
  },
  data_publicacao: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  visivel: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  }
}, {
  tableName: 'avisos',
  timestamps: true
});

module.exports = Aviso;
