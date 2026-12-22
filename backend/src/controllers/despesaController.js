const { Despesa, Condominio } = require('../models');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// A pasta não vai para o git, por isso é criada aqui se faltar
const PASTA_UPLOADS = path.join(__dirname, '../../uploads');
fs.mkdirSync(PASTA_UPLOADS, { recursive: true });

const apagarFicheiro = (ficheiro) => {
  if (ficheiro) fs.unlink(ficheiro, () => {});
};

const caminhoComprovativo = (despesa) => despesa.comprovativo_url
  ? path.join(PASTA_UPLOADS, path.basename(despesa.comprovativo_url))
  : null;

// ─── Configuração do Multer para upload de comprovativos ────────────────────

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, PASTA_UPLOADS);
  },
  filename: (req, file, cb) => {
    const nomeUnico = `${Date.now()}-${Math.round(Math.random() * 1E9)}`;
    const extensao = path.extname(file.originalname).toLowerCase();
    cb(null, `${nomeUnico}${extensao}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB máximo
  fileFilter: (req, file, cb) => {
    const extensao = ['.jpeg', '.jpg', '.png', '.pdf'].includes(path.extname(file.originalname).toLowerCase());
    const mimetype = ['image/jpeg', 'image/png', 'application/pdf'].includes(file.mimetype);
    if (extensao && mimetype) {
      cb(null, true);
    } else {
      const erro = new Error('Formato de ficheiro não suportado. Apenas JPEG, PNG e PDF.');
      erro.statusCode = 400;
      cb(erro);
    }
  }
});

// ─── Listar despesas de um condomínio ───────────────────────────────────────

const listar = async (req, res, next) => {
  try {
    const condominio = await Condominio.findOne({
      where: {
        id: req.params.condominioId,
        administrador_id: req.utilizador.id
      }
    });

    if (!condominio) {
      return res.status(404).json({
        erro: 'Condomínio não encontrado.'
      });
    }

    const despesas = await Despesa.findAll({
      where: { condominio_id: req.params.condominioId },
      order: [['data_despesa', 'DESC']]
    });

    res.json(despesas);
  } catch (erro) {
    next(erro);
  }
};

// ─── Criar despesa ──────────────────────────────────────────────────────────

const criar = async (req, res, next) => {
  try {
    const { condominio_id, descricao, categoria, valor, data_despesa } = req.body;

    const condominio = await Condominio.findOne({
      where: {
        id: condominio_id,
        administrador_id: req.utilizador.id
      }
    });

    if (!condominio) {
      apagarFicheiro(req.file?.path);
      return res.status(404).json({
        erro: 'Condomínio não encontrado.'
      });
    }

    const despesa = await Despesa.create({
      condominio_id,
      descricao,
      categoria,
      valor,
      data_despesa,
      comprovativo_url: req.file ? `/uploads/${req.file.filename}` : null
    });

    res.status(201).json({
      mensagem: 'Despesa registada com sucesso.',
      despesa
    });
  } catch (erro) {
    apagarFicheiro(req.file?.path);
    next(erro);
  }
};

// ─── Actualizar despesa ─────────────────────────────────────────────────────

const actualizar = async (req, res, next) => {
  try {
    const despesa = await Despesa.findByPk(req.params.id, {
      include: [{
        model: Condominio,
        as: 'condominio'
      }]
    });

    if (!despesa || despesa.condominio.administrador_id !== req.utilizador.id) {
      apagarFicheiro(req.file?.path);
      return res.status(404).json({
        erro: 'Despesa não encontrada.'
      });
    }

    const { descricao, categoria, valor, data_despesa } = req.body;

    const ficheiroAntigo = caminhoComprovativo(despesa);

    await despesa.update({
      descricao: descricao || despesa.descricao,
      categoria: categoria || despesa.categoria,
      valor: valor || despesa.valor,
      data_despesa: data_despesa || despesa.data_despesa,
      comprovativo_url: req.file ? `/uploads/${req.file.filename}` : despesa.comprovativo_url
    });

    if (req.file) apagarFicheiro(ficheiroAntigo);

    res.json({
      mensagem: 'Despesa actualizada com sucesso.',
      despesa
    });
  } catch (erro) {
    apagarFicheiro(req.file?.path);
    next(erro);
  }
};

// ─── Eliminar despesa ───────────────────────────────────────────────────────

const eliminar = async (req, res, next) => {
  try {
    const despesa = await Despesa.findByPk(req.params.id, {
      include: [{
        model: Condominio,
        as: 'condominio'
      }]
    });

    if (!despesa || despesa.condominio.administrador_id !== req.utilizador.id) {
      return res.status(404).json({
        erro: 'Despesa não encontrada.'
      });
    }

    const ficheiro = caminhoComprovativo(despesa);
    await despesa.destroy();
    apagarFicheiro(ficheiro);

    res.json({
      mensagem: 'Despesa eliminada com sucesso.'
    });
  } catch (erro) {
    next(erro);
  }
};

// ─── Descarregar comprovativo ───────────────────────────────────────────────

const comprovativo = async (req, res, next) => {
  try {
    const despesa = await Despesa.findByPk(req.params.id, {
      include: [{
        model: Condominio,
        as: 'condominio'
      }]
    });
    const ficheiro = despesa && despesa.condominio.administrador_id === req.utilizador.id
      ? caminhoComprovativo(despesa)
      : null;

    if (!ficheiro || !fs.existsSync(ficheiro)) {
      return res.status(404).json({
        erro: 'Comprovativo não encontrado.'
      });
    }

    res.sendFile(ficheiro);
  } catch (erro) {
    next(erro);
  }
};

module.exports = { listar, comprovativo, criar, actualizar, eliminar, upload };
