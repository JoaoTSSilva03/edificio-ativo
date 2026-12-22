const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const errorHandler = require('./middlewares/errorHandler');

// Importar rotas
const authRoutes = require('./routes/authRoutes');
const condominioRoutes = require('./routes/condominioRoutes');
const fracaoRoutes = require('./routes/fracaoRoutes');
const condominoRoutes = require('./routes/condominoRoutes');
const quotaRoutes = require('./routes/quotaRoutes');
const despesaRoutes = require('./routes/despesaRoutes');
const avisoRoutes = require('./routes/avisoRoutes');
const ocorrenciaRoutes = require('./routes/ocorrenciaRoutes');
const reciboRoutes = require('./routes/reciboRoutes');
const reuniaoRoutes = require('./routes/reuniaoRoutes');

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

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

module.exports = app;
