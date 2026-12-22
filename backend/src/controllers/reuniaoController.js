const { sequelize, Reuniao, PontoOrdemTrabalhos, PresencaReuniao, Condominio, Condomino, Fracao } = require('../models');
const { podeVerCondominio } = require('../utils/acesso');

// Os condóminos vêem quem vai à reunião, mas não o email dos vizinhos
const atributosPresenca = (utilizador) =>
  utilizador.tipo === 'administrador' ? ['id', 'nome', 'email'] : ['id', 'nome'];

// ─── Listar reuniões de um condomínio ───────────────────────────────────────

const listarPorCondominio = async (req, res, next) => {
  try {
    const condominioId = req.params.condominioId;

    // Verificar acesso
    if (!await podeVerCondominio(req.utilizador, condominioId)) {
      return res.status(404).json({ erro: 'Condomínio não encontrado.' });
    }

    const reunioes = await Reuniao.findAll({
      where: { condominio_id: condominioId },
      include: [
        { model: PontoOrdemTrabalhos, as: 'pontos', order: [['numero', 'ASC']] },
        {
          model: PresencaReuniao, as: 'presencas',
          include: [{ model: Condomino, as: 'condomino', attributes: atributosPresenca(req.utilizador) }]
        }
      ],
      order: [['data_reuniao', 'DESC'], [{ model: PontoOrdemTrabalhos, as: 'pontos' }, 'numero', 'ASC']]
    });

    res.json(reunioes);
  } catch (erro) { next(erro); }
};

// ─── Obter uma reunião por ID ───────────────────────────────────────────────

const obter = async (req, res, next) => {
  try {
    const reuniao = await Reuniao.findByPk(req.params.id, {
      include: [
        { model: Condominio, as: 'condominio', attributes: ['id', 'nome', 'administrador_id'] },
        { model: PontoOrdemTrabalhos, as: 'pontos', order: [['numero', 'ASC']] },
        {
          model: PresencaReuniao, as: 'presencas',
          include: [{ model: Condomino, as: 'condomino', attributes: atributosPresenca(req.utilizador) }]
        }
      ],
      order: [[{ model: PontoOrdemTrabalhos, as: 'pontos' }, 'numero', 'ASC']]
    });

    if (!reuniao || !await podeVerCondominio(req.utilizador, reuniao.condominio_id)) {
      return res.status(404).json({ erro: 'Reunião não encontrada.' });
    }

    res.json(reuniao);
  } catch (erro) { next(erro); }
};

// ─── Criar reunião com pontos da ordem de trabalhos ─────────────────────────

const criar = async (req, res, next) => {
  try {
    const { condominio_id, titulo, data_reuniao, local, observacoes, pontos } = req.body;

    // Verificar que o condomínio pertence ao admin
    const condo = await Condominio.findOne({
      where: { id: condominio_id, administrador_id: req.utilizador.id }
    });
    if (!condo) return res.status(404).json({ erro: 'Condomínio não encontrado.' });

    if (!pontos || pontos.length === 0) {
      return res.status(400).json({ erro: 'A reunião deve ter pelo menos um ponto na ordem de trabalhos.' });
    }

    // Criar reunião
    const reuniao = await sequelize.transaction(async (transaction) => {
      const nova = await Reuniao.create({
        condominio_id, titulo, data_reuniao, local,
        observacoes: observacoes || null,
        estado: 'agendada'
      }, { transaction });

      // Criar pontos da ordem de trabalhos
      await PontoOrdemTrabalhos.bulkCreate(pontos.map((descricao, i) => ({
        reuniao_id: nova.id,
        numero: i + 1,
        descricao
      })), { transaction, validate: true });

      return nova;
    });

    // Devolver reunião completa
    const resultado = await Reuniao.findByPk(reuniao.id, {
      include: [{ model: PontoOrdemTrabalhos, as: 'pontos' }],
      order: [[{ model: PontoOrdemTrabalhos, as: 'pontos' }, 'numero', 'ASC']]
    });

    res.status(201).json({ mensagem: 'Reunião agendada com sucesso.', reuniao: resultado });
  } catch (erro) { next(erro); }
};

// ─── Actualizar reunião ─────────────────────────────────────────────────────

const actualizar = async (req, res, next) => {
  try {
    const reuniao = await Reuniao.findByPk(req.params.id, {
      include: [{ model: Condominio, as: 'condominio' }]
    });

    if (!reuniao || reuniao.condominio.administrador_id !== req.utilizador.id) {
      return res.status(404).json({ erro: 'Reunião não encontrada.' });
    }

    // Editar os pontos apagaria as decisões já registadas em acta
    if (reuniao.estado !== 'agendada') {
      return res.status(400).json({ erro: 'Só é possível editar reuniões agendadas.' });
    }

    const { titulo, data_reuniao, local, observacoes, pontos } = req.body;

    await sequelize.transaction(async (transaction) => {
      await reuniao.update({
        titulo: titulo || reuniao.titulo,
        data_reuniao: data_reuniao || reuniao.data_reuniao,
        local: local || reuniao.local,
        observacoes: observacoes !== undefined ? observacoes : reuniao.observacoes
      }, { transaction });

      // Se enviou pontos, actualizar
      if (pontos && pontos.length > 0) {
        await PontoOrdemTrabalhos.destroy({ where: { reuniao_id: reuniao.id }, transaction });
        await PontoOrdemTrabalhos.bulkCreate(pontos.map((ponto, i) => ({
          reuniao_id: reuniao.id,
          numero: i + 1,
          descricao: typeof ponto === 'string' ? ponto : ponto.descricao
        })), { transaction, validate: true });
      }
    });

    const resultado = await Reuniao.findByPk(reuniao.id, {
      include: [{ model: PontoOrdemTrabalhos, as: 'pontos' }],
      order: [[{ model: PontoOrdemTrabalhos, as: 'pontos' }, 'numero', 'ASC']]
    });

    res.json({ mensagem: 'Reunião actualizada.', reuniao: resultado });
  } catch (erro) { next(erro); }
};

// ─── Registar acta (decisões por ponto) ─────────────────────────────────────

const registarActa = async (req, res, next) => {
  try {
    const reuniao = await Reuniao.findByPk(req.params.id, {
      include: [
        { model: Condominio, as: 'condominio' },
        { model: PontoOrdemTrabalhos, as: 'pontos' }
      ]
    });

    if (!reuniao || reuniao.condominio.administrador_id !== req.utilizador.id) {
      return res.status(404).json({ erro: 'Reunião não encontrada.' });
    }

    if (reuniao.estado === 'cancelada') {
      return res.status(400).json({ erro: 'Não é possível registar acta de uma reunião cancelada.' });
    }

    const { decisoes } = req.body;
    // decisoes = [{ ponto_id: 1, decisao: "Aprovado por unanimidade" }, ...]

    if (!decisoes || decisoes.length === 0) {
      return res.status(400).json({ erro: 'Deve registar pelo menos uma decisão.' });
    }

    // Actualizar cada ponto com a decisão
    for (const d of decisoes) {
      await PontoOrdemTrabalhos.update(
        { decisao: d.decisao },
        { where: { id: d.ponto_id, reuniao_id: reuniao.id } }
      );
    }

    // Marcar como realizada
    await reuniao.update({ estado: 'realizada' });

    res.json({ mensagem: 'Acta registada e reunião marcada como realizada.' });
  } catch (erro) { next(erro); }
};

// ─── Alterar estado (cancelar) ──────────────────────────────────────────────

const alterarEstado = async (req, res, next) => {
  try {
    const reuniao = await Reuniao.findByPk(req.params.id, {
      include: [{ model: Condominio, as: 'condominio' }]
    });

    if (!reuniao || reuniao.condominio.administrador_id !== req.utilizador.id) {
      return res.status(404).json({ erro: 'Reunião não encontrada.' });
    }

    const { estado } = req.body;

    if (estado === 'cancelada' && reuniao.estado === 'realizada') {
      return res.status(400).json({ erro: 'Não é possível cancelar uma reunião já realizada.' });
    }

    await reuniao.update({ estado });
    res.json({ mensagem: `Reunião ${estado === 'cancelada' ? 'cancelada' : 'actualizada'}.` });
  } catch (erro) { next(erro); }
};

// ─── Eliminar reunião ───────────────────────────────────────────────────────

const eliminar = async (req, res, next) => {
  try {
    const reuniao = await Reuniao.findByPk(req.params.id, {
      include: [{ model: Condominio, as: 'condominio' }]
    });

    if (!reuniao || reuniao.condominio.administrador_id !== req.utilizador.id) {
      return res.status(404).json({ erro: 'Reunião não encontrada.' });
    }

    await PontoOrdemTrabalhos.destroy({ where: { reuniao_id: reuniao.id } });
    await PresencaReuniao.destroy({ where: { reuniao_id: reuniao.id } });
    await reuniao.destroy();

    res.json({ mensagem: 'Reunião eliminada.' });
  } catch (erro) { next(erro); }
};

// ─── Confirmar/retirar presença (condómino) ─────────────────────────────────

const confirmarPresenca = async (req, res, next) => {
  try {
    const reuniaoId = req.params.id;
    const condominoId = req.utilizador.id;

    const reuniao = await Reuniao.findByPk(reuniaoId);
    if (!reuniao) return res.status(404).json({ erro: 'Reunião não encontrada.' });

    if (reuniao.estado !== 'agendada') {
      return res.status(400).json({ erro: 'Só é possível confirmar presença em reuniões agendadas.' });
    }

    // Verificar que o condómino tem fracção neste condomínio
    const fracao = await Fracao.findOne({
      where: { condominio_id: reuniao.condominio_id, condomino_id: condominoId }
    });
    if (!fracao) return res.status(403).json({ erro: 'Não tem fracções neste condomínio.' });

    // Verificar se já confirmou
    const existente = await PresencaReuniao.findOne({
      where: { reuniao_id: reuniaoId, condomino_id: condominoId }
    });

    if (existente) {
      // Retirar presença
      await existente.destroy();
      res.json({ mensagem: 'Presença retirada.', confirmado: false });
    } else {
      // Confirmar presença
      await PresencaReuniao.create({ reuniao_id: reuniaoId, condomino_id: condominoId });
      res.json({ mensagem: 'Presença confirmada.', confirmado: true });
    }
  } catch (erro) { next(erro); }
};

module.exports = { listarPorCondominio, obter, criar, actualizar, registarActa, alterarEstado, eliminar, confirmarPresenca };
