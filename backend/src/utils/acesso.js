const { Op } = require('sequelize');
const { Condominio, Condomino, Fracao } = require('../models');

// Verifica se o utilizador autenticado pode consultar um condomínio:
// o administrador que o gere ou um condómino com fracção nele
const podeVerCondominio = async (utilizador, condominioId) => {
  if (utilizador.tipo === 'administrador') {
    return !!(await Condominio.findOne({
      where: { id: condominioId, administrador_id: utilizador.id }
    }));
  }
  return !!(await Fracao.findOne({
    where: { condominio_id: condominioId, condomino_id: utilizador.id }
  }));
};

// Condição que limita os condóminos aos que o administrador pode ver:
// os que registou e os que têm fracções nos seus condomínios
const filtroCondominosVisiveis = async (administradorId) => {
  const fracoes = await Fracao.findAll({
    where: { condomino_id: { [Op.not]: null } },
    attributes: ['condomino_id'],
    include: [{
      model: Condominio,
      as: 'condominio',
      attributes: [],
      required: true,
      where: { administrador_id: administradorId }
    }]
  });
  const ids = [...new Set(fracoes.map(f => f.condomino_id))];
  return { [Op.or]: [{ administrador_id: administradorId }, { id: { [Op.in]: ids } }] };
};

const podeVerCondomino = async (administradorId, condominoId) => {
  const visiveis = await filtroCondominosVisiveis(administradorId);
  return !!(await Condomino.findOne({ where: { [Op.and]: [{ id: condominoId }, visiveis] } }));
};

module.exports = { podeVerCondominio, filtroCondominosVisiveis, podeVerCondomino };
