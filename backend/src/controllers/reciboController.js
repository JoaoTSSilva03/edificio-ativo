const PDFDocument = require('pdfkit');
const { Quota, Fracao, Condominio, Condomino } = require('../models');

// ─── Gerar recibo em PDF ────────────────────────────────────────────────────

const gerarRecibo = async (req, res, next) => {
  try {
    const quota = await Quota.findByPk(req.params.id, {
      include: [{
        model: Fracao,
        as: 'fracao',
        include: [
          {
            model: Condominio,
            as: 'condominio'
          },
          {
            model: Condomino,
            as: 'condomino'
          }
        ]
      }]
    });

    if (!quota) {
      return res.status(404).json({ erro: 'Quota não encontrada.' });
    }

    // Verificar acesso: admin do condomínio ou o próprio condómino
    if (req.utilizador.tipo === 'administrador') {
      if (quota.fracao.condominio.administrador_id !== req.utilizador.id) {
        return res.status(403).json({ erro: 'Sem permissão.' });
      }
    } else if (req.utilizador.tipo === 'condomino') {
      if (quota.fracao.condomino_id !== req.utilizador.id) {
        return res.status(403).json({ erro: 'Sem permissão.' });
      }
    }

    if (quota.estado !== 'paga') {
      return res.status(400).json({ erro: 'Só é possível gerar recibo para quotas pagas.' });
    }

    // ─── Construir PDF ──────────────────────────────────────────────────

    const doc = new PDFDocument({
      size: 'A4',
      margin: 60,
      info: {
        Title: `Recibo - Quota ${formatarDataPT(quota.data_emissao)}`,
        Author: 'Edifício Ativo',
        Subject: 'Recibo de pagamento de quota'
      }
    });

    // Headers para download
    const nomeFicheiro = `recibo_${quota.id}_${quota.data_emissao}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${nomeFicheiro}"`);

    doc.pipe(res);

    const condominio = quota.fracao.condominio;
    const condomino = quota.fracao.condomino;
    const fracao = quota.fracao;

    // ─── Cabeçalho ──────────────────────────────────────────────────────

    // Barra azul no topo
    doc.rect(0, 0, doc.page.width, 8).fill('#2B579A');

    // Logo e título
    doc.fontSize(24).font('Helvetica-Bold').fillColor('#2B579A')
       .text('Edifício Ativo', 60, 40);
    doc.fontSize(10).font('Helvetica').fillColor('#666666')
       .text('Gestão de Condomínios', 60, 68);

    // Número do recibo (lado direito)
    doc.fontSize(10).font('Helvetica').fillColor('#999999')
       .text('RECIBO N.º', 400, 40, { align: 'right' });
    doc.fontSize(18).font('Helvetica-Bold').fillColor('#2B579A')
       .text(`${String(quota.id).padStart(6, '0')}`, 400, 55, { align: 'right' });

    // Linha separadora
    doc.moveTo(60, 95).lineTo(535, 95).strokeColor('#E0E0E0').lineWidth(1).stroke();

    // ─── Dados do condomínio ────────────────────────────────────────────

    let y = 115;

    doc.fontSize(9).font('Helvetica').fillColor('#999999')
       .text('CONDOMÍNIO', 60, y);
    y += 16;
    doc.fontSize(12).font('Helvetica-Bold').fillColor('#333333')
       .text(condominio.nome, 60, y);
    y += 18;
    doc.fontSize(10).font('Helvetica').fillColor('#555555')
       .text(condominio.morada, 60, y);
    y += 15;
    doc.text(`${condominio.codigo_postal} ${condominio.localidade}`, 60, y);
    y += 15;
    doc.text(`NIF: ${condominio.nif_condominio}`, 60, y);
    if (condominio.iban) {
      y += 15;
      doc.text(`IBAN: ${condominio.iban}`, 60, y);
    }

    // ─── Dados do condómino ─────────────────────────────────────────────

    y = 115;
    doc.fontSize(9).font('Helvetica').fillColor('#999999')
       .text('CONDÓMINO', 350, y);
    y += 16;

    if (condomino) {
      doc.fontSize(12).font('Helvetica-Bold').fillColor('#333333')
         .text(condomino.nome, 350, y);
      y += 18;
      doc.fontSize(10).font('Helvetica').fillColor('#555555')
         .text(`NIF: ${condomino.nif}`, 350, y);
      y += 15;
      doc.text(`Email: ${condomino.email}`, 350, y);
      if (condomino.telefone) {
        y += 15;
        doc.text(`Tel: ${condomino.telefone}`, 350, y);
      }
    } else {
      doc.fontSize(10).font('Helvetica').fillColor('#555555')
         .text('(proprietário não atribuído)', 350, y);
    }

    // ─── Linha separadora ───────────────────────────────────────────────

    y = 230;
    doc.moveTo(60, y).lineTo(535, y).strokeColor('#E0E0E0').lineWidth(1).stroke();

    // ─── Título do recibo ───────────────────────────────────────────────

    y += 20;
    doc.fontSize(16).font('Helvetica-Bold').fillColor('#2B579A')
       .text('Recibo de Pagamento de Quota', 60, y, { align: 'center' });

    // ─── Tabela de detalhes ─────────────────────────────────────────────

    y += 40;

    // Cabeçalho da tabela
    doc.rect(60, y, 475, 30).fill('#F5F7FA');
    doc.fontSize(9).font('Helvetica-Bold').fillColor('#555555');
    doc.text('DESCRIÇÃO', 75, y + 10);
    doc.text('FRACÇÃO', 260, y + 10);
    doc.text('PERMILAGEM', 340, y + 10);
    doc.text('VALOR', 450, y + 10, { align: 'right', width: 70 });

    y += 30;

    // Linha de dados
    doc.rect(60, y, 475, 35).fill('#FFFFFF');
    doc.moveTo(60, y + 35).lineTo(535, y + 35).strokeColor('#E8E8E8').lineWidth(0.5).stroke();

    const mesAno = formatarMesAnoPT(quota.data_emissao);
    doc.fontSize(10).font('Helvetica').fillColor('#333333');
    doc.text(`Quota mensal - ${mesAno}`, 75, y + 12);
    doc.text(fracao.designacao, 260, y + 12);
    doc.text(`${fracao.permilagem}‰`, 340, y + 12);
    doc.fontSize(11).font('Helvetica-Bold')
       .text(formatarMoeda(quota.valor), 450, y + 11, { align: 'right', width: 70 });

    // ─── Fundo de reserva ───────────────────────────────────────────────

    y += 35;
    const fundoReserva = parseFloat(condominio.fundo_reserva_perc) || 10;
    const valorFundo = parseFloat(quota.valor) * (fundoReserva / 100);

    doc.rect(60, y, 475, 25).fill('#F9F9F9');
    doc.fontSize(9).font('Helvetica').fillColor('#888888');
    doc.text(`(do qual ${fundoReserva}% para fundo de reserva: ${formatarMoeda(valorFundo)})`, 75, y + 7);

    // ─── Total ──────────────────────────────────────────────────────────

    y += 35;
    doc.rect(60, y, 475, 40).fill('#2B579A');
    doc.fontSize(12).font('Helvetica-Bold').fillColor('#FFFFFF');
    doc.text('TOTAL PAGO', 75, y + 13);
    doc.fontSize(16).font('Helvetica-Bold')
       .text(formatarMoeda(quota.valor), 400, y + 11, { align: 'right', width: 120 });

    // ─── Datas ──────────────────────────────────────────────────────────

    y += 60;
    doc.fontSize(10).font('Helvetica').fillColor('#555555');

    // Coluna esquerda
    doc.font('Helvetica-Bold').text('Data de emissão:', 60, y);
    doc.font('Helvetica').text(formatarDataPT(quota.data_emissao), 170, y);

    y += 18;
    doc.font('Helvetica-Bold').text('Data de vencimento:', 60, y);
    doc.font('Helvetica').text(formatarDataPT(quota.data_vencimento), 170, y);

    y += 18;
    doc.font('Helvetica-Bold').text('Data de pagamento:', 60, y);
    doc.font('Helvetica').text(formatarDataPT(quota.data_pagamento), 170, y);

    // ─── Nota legal ─────────────────────────────────────────────────────

    y += 50;
    doc.moveTo(60, y).lineTo(535, y).strokeColor('#E0E0E0').lineWidth(0.5).stroke();

    y += 15;
    doc.fontSize(8).font('Helvetica').fillColor('#999999');
    doc.text(
      'Este recibo serve como comprovativo de pagamento da quota de condomínio. ' +
      'O fundo de reserva é constituído nos termos do artigo 1424.º do Código Civil Português. ' +
      'Documento gerado electronicamente pela plataforma Edifício Ativo.',
      60, y, { width: 475, align: 'justify', lineGap: 3 }
    );

    // ─── Rodapé ─────────────────────────────────────────────────────────

    const footerY = doc.page.height - 50;
    doc.rect(0, footerY - 5, doc.page.width, 55).fill('#F5F7FA');
    doc.fontSize(8).font('Helvetica').fillColor('#AAAAAA');
    doc.text('Edifício Ativo - Gestão de Condomínios', 60, footerY + 5, { align: 'center' });
    doc.text(`Gerado em ${formatarDataPT(new Date().toISOString().split('T')[0])} às ${new Date().toLocaleTimeString('pt-PT')}`, 60, footerY + 18, { align: 'center' });

    doc.end();

  } catch (erro) {
    next(erro);
  }
};

// ─── Helpers de formatação ──────────────────────────────────────────────────

function formatarDataPT(data) {
  if (!data) return '—';
  const d = new Date(data);
  return d.toLocaleDateString('pt-PT');
}

function formatarMesAnoPT(data) {
  const d = new Date(data);
  const meses = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];
  return `${meses[d.getMonth()]} de ${d.getFullYear()}`;
}

function formatarMoeda(valor) {
  return new Intl.NumberFormat('pt-PT', {
    style: 'currency',
    currency: 'EUR'
  }).format(valor || 0);
}

module.exports = { gerarRecibo };
