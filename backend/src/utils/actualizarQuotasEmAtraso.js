const { Quota } = require('../models');
const { Op } = require('sequelize');

// Actualiza quotas pendentes para "em_atraso" quando a data de vencimento já passou
// Esta função é chamada no arranque do servidor e periodicamente
const actualizarQuotasEmAtraso = async () => {
  try {
    const hoje = new Date().toISOString().split('T')[0];

    const [count] = await Quota.update(
      { estado: 'em_atraso' },
      {
        where: {
          estado: 'pendente',
          data_vencimento: { [Op.lt]: hoje }
        }
      }
    );

    if (count > 0) {
      console.log(`${count} quota(s) actualizada(s) para "em_atraso".`);
    }

    return count;
  } catch (erro) {
    console.error('Erro ao actualizar quotas em atraso:', erro);
    return 0;
  }
};

module.exports = actualizarQuotasEmAtraso;
