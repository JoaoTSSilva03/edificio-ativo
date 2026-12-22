const { Aviso, Condominio } = require('../models');
const { podeVerCondominio } = require('../utils/acesso');

// ─── Listar avisos de um condomínio ─────────────────────────────────────────

const listar = async (req, res, next) => {
  try {
    const condominioId = req.params.condominioId;

    // Se for administrador, verificar que o condomínio lhe pertence
    if (req.utilizador.tipo === 'administrador') {
      const condominio = await Condominio.findOne({
        where: {
          id: condominioId,
          administrador_id: req.utilizador.id
        }
      });

      if (!condominio) {
        return res.status(404).json({
          erro: 'Condomínio não encontrado.'
        });
      }

      // Admin vê todos os avisos, incluindo não visíveis
      const avisos = await Aviso.findAll({
        where: { condominio_id: condominioId },
        order: [['data_publicacao', 'DESC']]
      });

      return res.json(avisos);
    }

    if (!await podeVerCondominio(req.utilizador, condominioId)) {
      return res.status(404).json({
        erro: 'Condomínio não encontrado.'
      });
    }

    // Se for condómino, mostrar apenas avisos visíveis
    const avisos = await Aviso.findAll({
      where: {
        condominio_id: condominioId,
        visivel: true
      },
      order: [['data_publicacao', 'DESC']]
    });

    res.json(avisos);
  } catch (erro) {
    next(erro);
  }
};

// ─── Criar aviso ────────────────────────────────────────────────────────────

const criar = async (req, res, next) => {
  try {
    const { condominio_id, titulo, conteudo, data_publicacao, visivel } = req.body;

    const condominio = await Condominio.findOne({
      where: {
        id: condominio_id,
        administrador_id: req.utilizador.id
      }
    });

    if (!condominio) {
      return res.status(404).json({
        erro: 'Condomínio não encontrado.'
      });
    }

    const aviso = await Aviso.create({
      condominio_id,
      titulo,
      conteudo,
      data_publicacao: data_publicacao || new Date().toISOString().split('T')[0],
      visivel: visivel !== undefined ? visivel : false
    });

    res.status(201).json({
      mensagem: 'Aviso criado com sucesso.',
      aviso
    });
  } catch (erro) {
    next(erro);
  }
};

// ─── Actualizar aviso ───────────────────────────────────────────────────────

const actualizar = async (req, res, next) => {
  try {
    const aviso = await Aviso.findByPk(req.params.id, {
      include: [{
        model: Condominio,
        as: 'condominio'
      }]
    });

    if (!aviso || aviso.condominio.administrador_id !== req.utilizador.id) {
      return res.status(404).json({
        erro: 'Aviso não encontrado.'
      });
    }

    const { titulo, conteudo, data_publicacao, visivel } = req.body;

    await aviso.update({
      titulo: titulo || aviso.titulo,
      conteudo: conteudo || aviso.conteudo,
      data_publicacao: data_publicacao || aviso.data_publicacao,
      visivel: visivel !== undefined ? visivel : aviso.visivel
    });

    res.json({
      mensagem: 'Aviso actualizado com sucesso.',
      aviso
    });
  } catch (erro) {
    next(erro);
  }
};

// ─── Eliminar aviso ─────────────────────────────────────────────────────────

const eliminar = async (req, res, next) => {
  try {
    const aviso = await Aviso.findByPk(req.params.id, {
      include: [{
        model: Condominio,
        as: 'condominio'
      }]
    });

    if (!aviso || aviso.condominio.administrador_id !== req.utilizador.id) {
      return res.status(404).json({
        erro: 'Aviso não encontrado.'
      });
    }

    await aviso.destroy();

    res.json({
      mensagem: 'Aviso eliminado com sucesso.'
    });
  } catch (erro) {
    next(erro);
  }
};

module.exports = { listar, criar, actualizar, eliminar };
