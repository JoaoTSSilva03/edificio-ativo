const sequelize = require('../config/database');

const Administrador = require('./Administrador');
const Condominio = require('./Condominio');
const Condomino = require('./Condomino');
const Fracao = require('./Fracao');
const Quota = require('./Quota');
const Despesa = require('./Despesa');
const Aviso = require('./Aviso');
const Ocorrencia = require('./Ocorrencia');
const Reuniao = require('./Reuniao');
const PontoOrdemTrabalhos = require('./PontoOrdemTrabalhos');
const PresencaReuniao = require('./PresencaReuniao');

// ─── Associações existentes ─────────────────────────────────────────────────

Administrador.hasMany(Condominio, { foreignKey: 'administrador_id', as: 'condominios' });
Condominio.belongsTo(Administrador, { foreignKey: 'administrador_id', as: 'administrador' });

Condominio.hasMany(Fracao, { foreignKey: 'condominio_id', as: 'fracoes' });
Fracao.belongsTo(Condominio, { foreignKey: 'condominio_id', as: 'condominio' });

Condomino.hasMany(Fracao, { foreignKey: 'condomino_id', as: 'fracoes' });
Fracao.belongsTo(Condomino, { foreignKey: 'condomino_id', as: 'condomino' });

Fracao.hasMany(Quota, { foreignKey: 'fracao_id', as: 'quotas' });
Quota.belongsTo(Fracao, { foreignKey: 'fracao_id', as: 'fracao' });

Condominio.hasMany(Despesa, { foreignKey: 'condominio_id', as: 'despesas' });
Despesa.belongsTo(Condominio, { foreignKey: 'condominio_id', as: 'condominio' });

Condominio.hasMany(Aviso, { foreignKey: 'condominio_id', as: 'avisos' });
Aviso.belongsTo(Condominio, { foreignKey: 'condominio_id', as: 'condominio' });

Condominio.hasMany(Ocorrencia, { foreignKey: 'condominio_id', as: 'ocorrencias' });
Ocorrencia.belongsTo(Condominio, { foreignKey: 'condominio_id', as: 'condominio' });

Condomino.hasMany(Ocorrencia, { foreignKey: 'condomino_id', as: 'ocorrencias' });
Ocorrencia.belongsTo(Condomino, { foreignKey: 'condomino_id', as: 'condomino' });

// ─── Associações de Reuniões ────────────────────────────────────────────────

Condominio.hasMany(Reuniao, { foreignKey: 'condominio_id', as: 'reunioes' });
Reuniao.belongsTo(Condominio, { foreignKey: 'condominio_id', as: 'condominio' });

Reuniao.hasMany(PontoOrdemTrabalhos, { foreignKey: 'reuniao_id', as: 'pontos', onDelete: 'CASCADE' });
PontoOrdemTrabalhos.belongsTo(Reuniao, { foreignKey: 'reuniao_id', as: 'reuniao' });

Reuniao.hasMany(PresencaReuniao, { foreignKey: 'reuniao_id', as: 'presencas', onDelete: 'CASCADE' });
PresencaReuniao.belongsTo(Reuniao, { foreignKey: 'reuniao_id', as: 'reuniao' });

Condomino.hasMany(PresencaReuniao, { foreignKey: 'condomino_id', as: 'presencas' });
PresencaReuniao.belongsTo(Condomino, { foreignKey: 'condomino_id', as: 'condomino' });

module.exports = {
  sequelize, Administrador, Condominio, Condomino, Fracao,
  Quota, Despesa, Aviso, Ocorrencia,
  Reuniao, PontoOrdemTrabalhos, PresencaReuniao
};
