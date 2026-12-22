require('dotenv').config();

const app = require('./src/app');
const { sequelize } = require('./src/models');
const actualizarQuotasEmAtraso = require('./src/utils/actualizarQuotasEmAtraso');
const atribuirCondominosAntigos = require('./src/utils/atribuirCondominosAntigos');

const PORT = process.env.PORT || 5000;

async function iniciar() {
  if (!process.env.JWT_SECRET) {
    console.error('Falta definir JWT_SECRET no ficheiro .env (ver .env.example).');
    process.exit(1);
  }

  try {
    await sequelize.authenticate();
    console.log('Ligação à base de dados estabelecida com sucesso.');
    await sequelize.sync({ alter: true });
    console.log('Modelos sincronizados com a base de dados.');
    await atribuirCondominosAntigos();
    await actualizarQuotasEmAtraso();
    setInterval(actualizarQuotasEmAtraso, 60 * 60 * 1000);
    app.listen(PORT, () => {
      console.log(`Servidor a correr na porta ${PORT}`);
      console.log(`API disponível em http://localhost:${PORT}/api`);
    });
  } catch (erro) {
    console.error('Erro ao iniciar o servidor:', erro);
    process.exit(1);
  }
}

iniciar();
