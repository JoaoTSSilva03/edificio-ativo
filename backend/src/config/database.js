const { Sequelize } = require('sequelize');
require('dotenv').config();

// Nos testes usa-se uma base de dados SQLite em memória
const sequelize = process.env.NODE_ENV === 'test' ? new Sequelize({
  dialect: 'sqlite',
  storage: ':memory:',
  logging: false,
  define: { underscored: true, timestamps: true }
}) : new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    dialect: 'postgres',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    define: {
      // Usar snake_case nas colunas (created_at em vez de createdAt)
      underscored: true,
      // Adicionar automaticamente created_at e updated_at
      timestamps: true
    },
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  }
);

module.exports = sequelize;
