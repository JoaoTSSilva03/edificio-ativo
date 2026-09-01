const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { sequelize } = require('./src/models');
const errorHandler = require('./src/middlewares/errorHandler');
const actualizarQuotasEmAtraso = require('./src/utils/actualizarQuotasEmAtraso');

// Importar rotas
const authRoutes = require('./src/routes/authRoutes');
const condominioRoutes = require('./src/routes/condominioRoutes');
const fracaoRoutes = require('./src/routes/fracaoRoutes');
const condominoRoutes = require('./src/routes/condominoRoutes');
const quotaRoutes = require('./src/routes/quotaRoutes');
const despesaRoutes = require('./src/routes/despesaRoutes');
const avisoRoutes = require('./src/routes/avisoRoutes');
const ocorrenciaRoutes = require('./src/routes/ocorrenciaRoutes');
const reciboRoutes = require('./src/routes/reciboRoutes');
const reuniaoRoutes = require('./src/routes/reuniaoRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/condominios', condominioRoutes);
app.use('/api/fracoes', fracaoRoutes);
app.use('/api/condominos', condominoRoutes);
app.use('/api/quotas', quotaRoutes);
app.use('/api/despesas', despesaRoutes);
app.use('/api/avisos', avisoRoutes);
app.use('/api/ocorrencias', ocorrenciaRoutes);
app.use('/api/recibos', reciboRoutes);
app.use('/api/reunioes', reuniaoRoutes);

app.get('/api', (req, res) => {
  res.json({ mensagem: 'API Edifício Ativo a funcionar', versao: '1.0.0' });
});

app.use(errorHandler);

async function iniciar() {
  try {
    await sequelize.authenticate();
    console.log('Ligação à base de dados estabelecida com sucesso.');
    await sequelize.sync({ alter: true });
    console.log('Modelos sincronizados com a base de dados.');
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
