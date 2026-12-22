const { Administrador, Condominio, Condomino, Fracao } = require('../models');

// Os condóminos criados antes de existir "administrador_id" não têm dono.
// Atribui-os ao administrador das suas fracções ou, se só existir um
// administrador, a esse. Os casos ambíguos ficam por atribuir e são avisados.
const atribuirCondominosAntigos = async () => {
  const semDono = await Condomino.findAll({
    where: { administrador_id: null },
    include: [{
      model: Fracao,
      as: 'fracoes',
      include: [{ model: Condominio, as: 'condominio' }]
    }]
  });
  if (semDono.length === 0) return;

  const admins = await Administrador.findAll({ attributes: ['id'] });
  let porAtribuir = 0;

  for (const condomino of semDono) {
    const donos = [...new Set(condomino.fracoes.map(f => f.condominio.administrador_id))];
    if (donos.length === 0 && admins.length === 1) donos.push(admins[0].id);

    if (donos.length === 1) {
      await condomino.update({ administrador_id: donos[0] });
    } else {
      porAtribuir++;
    }
  }

  if (porAtribuir > 0) {
    console.warn(`${porAtribuir} condómino(s) sem administrador atribuído. Preencha administrador_id na base de dados.`);
  }
};

module.exports = atribuirCondominosAntigos;
