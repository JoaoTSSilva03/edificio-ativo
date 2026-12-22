// ─── Formatação ─────────────────────────────────────────────────────────────

const utils = {
  // Escapar texto antes de o inserir em HTML (evita injecção de código)
  esc(valor) {
    return String(valor ?? '').replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  },

  // Formatar valor em euros
  formatarMoeda(valor) {
    return new Intl.NumberFormat('pt-PT', {
      style: 'currency',
      currency: 'EUR'
    }).format(valor || 0);
  },

  // Formatar data para formato português (dd/mm/yyyy)
  formatarData(data) {
    if (!data) return '\u2014';
    const d = new Date(data);
    return d.toLocaleDateString('pt-PT');
  },

  // Formatar data para input (yyyy-mm-dd)
  formatarDataInput(data) {
    if (!data) return '';
    const d = new Date(data);
    return d.toISOString().split('T')[0];
  },

  // Data de hoje em formato input
  hoje() {
    return new Date().toISOString().split('T')[0];
  },

  // ─── Toasts (notificações) ──────────────────────────────────────────────

  showToast(mensagem, tipo = 'success') {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${tipo}`;
    toast.innerHTML = `
      <span>${this.esc(mensagem)}</span>
      <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>
    `;

    container.appendChild(toast);

    // Remover automaticamente após 4 segundos
    setTimeout(() => {
      if (toast.parentElement) toast.remove();
    }, 4000);
  },

  // ─── Erros de validação nos formulários ───────────────────────────────────

  // Mostrar erros junto aos campos do formulário
  // campos = { nome: "O nome é obrigatório.", email: "Email inválido." }
  mostrarErrosCampos(campos) {
    // Limpar erros anteriores
    this.limparErrosCampos();

    if (!campos || typeof campos !== 'object') return;

    Object.entries(campos).forEach(([campo, mensagem]) => {
      // Tentar encontrar o input pelo id do campo
      const input = document.getElementById(campo);
      if (input) {
        // Adicionar classe de erro ao input
        input.classList.add('error');
        // Criar elemento de mensagem de erro
        const errorEl = document.createElement('span');
        errorEl.className = 'form-error';
        errorEl.textContent = mensagem;
        errorEl.setAttribute('data-field-error', campo);
        // Inserir depois do input (ou depois do form-hint se existir)
        const hint = input.parentElement.querySelector('.form-hint');
        if (hint) {
          hint.insertAdjacentElement('afterend', errorEl);
        } else {
          input.insertAdjacentElement('afterend', errorEl);
        }
        // Scroll para o primeiro erro
        if (Object.keys(campos)[0] === campo) {
          input.scrollIntoView({ behavior: 'smooth', block: 'center' });
          input.focus();
        }
      }
    });
  },

  // Limpar todos os erros de validação dos formulários
  limparErrosCampos() {
    // Remover classes de erro
    document.querySelectorAll('.form-control.error').forEach(el => {
      el.classList.remove('error');
    });
    // Remover mensagens de erro
    document.querySelectorAll('[data-field-error]').forEach(el => {
      el.remove();
    });
  },

  // Tratar um erro da API: mostra toast + erros nos campos se existirem
  tratarErro(erro) {
    this.showToast(erro.message, 'error');
    if (erro.campos) {
      this.mostrarErrosCampos(erro.campos);
    }
  },

  // ─── Modal ────────────────────────────────────────────────────────────────

  openModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
      this.limparErrosCampos();
      modal.classList.add('active');
    }
  },

  closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
      this.limparErrosCampos();
      modal.classList.remove('active');
    }
  },

  // ─── Confirmação ──────────────────────────────────────────────────────────

  async confirmar(mensagem) {
    return confirm(mensagem);
  },

  // ─── Loading ──────────────────────────────────────────────────────────────

  showLoading(containerId) {
    const container = document.getElementById(containerId);
    if (container) {
      container.innerHTML = `
        <div class="loading-container">
          <div class="spinner spinner-lg"></div>
          <p>A carregar...</p>
        </div>
      `;
    }
  },

  // ─── Empty State ──────────────────────────────────────────────────────────

  showEmpty(containerId, mensagem = 'Sem registos.') {
    const container = document.getElementById(containerId);
    if (container) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>${mensagem}</h3>
        </div>
      `;
    }
  },

  // ─── Estado das quotas ────────────────────────────────────────────────────

  badgeEstadoQuota(estado) {
    const map = {
      pendente: '<span class="badge badge-warning">Pendente</span>',
      paga: '<span class="badge badge-success">Paga</span>',
      em_atraso: '<span class="badge badge-danger">Em atraso</span>'
    };
    return map[estado] || estado;
  },

  // ─── Estado das ocorrências ───────────────────────────────────────────────

  badgeEstadoOcorrencia(estado) {
    const map = {
      aberta: '<span class="badge badge-danger">Aberta</span>',
      em_analise: '<span class="badge badge-warning">Em an\u00e1lise</span>',
      resolvida: '<span class="badge badge-success">Resolvida</span>'
    };
    return map[estado] || estado;
  },

  // ─── Prioridade das ocorrências ───────────────────────────────────────────

  badgePrioridade(prioridade) {
    const map = {
      baixa: '<span class="badge badge-secondary">Baixa</span>',
      media: '<span class="badge badge-info">M\u00e9dia</span>',
      alta: '<span class="badge badge-danger">Alta</span>'
    };
    return map[prioridade] || prioridade;
  },

  // ─── Categorias de despesas ───────────────────────────────────────────────

  formatarCategoria(categoria) {
    const map = {
      manutencao: 'Manuten\u00e7\u00e3o',
      limpeza: 'Limpeza',
      seguros: 'Seguros',
      electricidade: 'Electricidade',
      agua: '\u00c1gua',
      gas: 'G\u00e1s',
      elevador: 'Elevador',
      jardim: 'Jardim',
      seguranca: 'Seguran\u00e7a',
      outros: 'Outros'
    };
    return map[categoria] || categoria;
  },

  // ─── Condomínio seleccionado ──────────────────────────────────────────────

  getCondominioSelecionado() {
    return localStorage.getItem('condominio_selecionado');
  },

  setCondominioSelecionado(id) {
    localStorage.setItem('condominio_selecionado', id);
  },

  // ─── Setup da sidebar ─────────────────────────────────────────────────────

  setupSidebar() {
    const user = auth.getUtilizador();
    if (!user) return;

    // Preencher dados do utilizador na sidebar
    const avatar = document.getElementById('user-avatar');
    const nome = document.getElementById('user-name');
    const role = document.getElementById('user-role');

    if (avatar) avatar.textContent = auth.getIniciais();
    if (nome) nome.textContent = user.nome;
    if (role) role.textContent = user.tipo === 'administrador' ? 'Administrador' : 'Cond\u00f3mino';

    // Marcar link activo
    const currentPage = window.location.pathname.split('/').pop();
    document.querySelectorAll('.sidebar-link').forEach(link => {
      const href = link.getAttribute('href')?.split('/').pop();
      if (href === currentPage) {
        link.classList.add('active');
      }
    });

    // Botão de logout
    const btnLogout = document.getElementById('btn-logout');
    if (btnLogout) {
      btnLogout.addEventListener('click', () => auth.logout());
    }

    // Menu mobile
    const btnMenu = document.getElementById('btn-mobile-menu');
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');

    if (btnMenu && sidebar) {
      btnMenu.addEventListener('click', () => {
        sidebar.classList.toggle('open');
        if (overlay) overlay.classList.toggle('active');
      });

      if (overlay) {
        overlay.addEventListener('click', () => {
          sidebar.classList.remove('open');
          overlay.classList.remove('active');
        });
      }
    }
  },

  // ─── Comprovativo de despesa ──────────────────────────────────────────────

  async verComprovativo(despesaId) {
    // Abrir já a janela: depois do pedido o browser bloqueava o pop-up
    const janela = window.open('', '_blank');
    try {
      const response = await fetch(`${API_URL}/despesas/${despesaId}/comprovativo`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.erro || 'Erro ao abrir o comprovativo.');
      }
      const url = window.URL.createObjectURL(await response.blob());
      if (janela) janela.location.href = url;
      setTimeout(() => window.URL.revokeObjectURL(url), 60000);
    } catch (erro) {
      if (janela) janela.close();
      this.showToast(erro.message, 'error');
    }
  },

  // ─── Download de recibo PDF ───────────────────────────────────────────────

  async descarregarRecibo(quotaId) {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/recibos/${quotaId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.erro || 'Erro ao gerar recibo.');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `recibo_${quotaId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      this.showToast('Recibo descarregado.');
    } catch (erro) {
      this.showToast(erro.message, 'error');
    }
  }
};
