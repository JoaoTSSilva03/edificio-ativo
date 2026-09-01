const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Condominio = sequelize.define('Condominio', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  administrador_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'administradores',
      key: 'id'
    }
  },
  nome: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'O nome do condomínio é obrigatório.' }
    }
  },
  morada: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'A morada é obrigatória.' }
    }
  },
  codigo_postal: {
    type: DataTypes.STRING(8),
    allowNull: false,
    validate: {
      is: { args: /^\d{4}-\d{3}$/, msg: 'O código postal deve ter o formato XXXX-XXX.' }
    }
  },
  localidade: {
    type: DataTypes.STRING(100),
    allowNull: false
  },  
  nif_condominio: {
    type: DataTypes.STRING(9),
    allowNull: false,
    unique: { msg: 'Este NIF de condomínio já está registado.' },
    validate: {
      len: { args: [9, 9], msg: 'O NIF deve ter exactamente 9 dígitos.' },
      isNumeric: { msg: 'O NIF deve conter apenas números.' }
    }
  },
  iban: {
    type: DataTypes.STRING(25),
    allowNull: true
  },
  valor_base_mensal: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: { args: [0], msg: 'O valor base mensal não pode ser negativo.' }
    }
  },
  fundo_reserva_perc: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    defaultValue: 10.00,
    validate: {
      min: { args: [10], msg: 'O fundo de reserva não pode ser inferior a 10% (artigo 1424.º do Código Civil).' }
    }
  }
}, {
  tableName: 'condominios',
  timestamps: true
});

module.exports = Condominio;
