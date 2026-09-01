// ─── Gestão de Autenticação ──────────────────────────────────────────────────

const auth = {
  // Guardar dados de login
  setSession(token, utilizador) {
    localStorage.setItem('token', token);
    localStorage.setItem('utilizador', JSON.stringify(utilizador));
  },

  // Obter token
  getToken() {
    return localStorage.getItem('token');
  },

  // Obter dados do utilizador
  getUtilizador() {
    const data = localStorage.getItem('utilizador');
    return data ? JSON.parse(data) : null;
  },

  // Verificar se está autenticado
  isAuthenticated() {
    return !!this.getToken();
  },

  // Verificar se é administrador
  isAdmin() {
    const user = this.getUtilizador();
    return user && user.tipo === 'administrador';
  },

  // Verificar se é condómino
  isCondomino() {
    const user = this.getUtilizador();
    return user && user.tipo === 'condomino';
  },

  // Logout
  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('utilizador');
    localStorage.removeItem('condominio_selecionado');
    window.location.href = '/login.html';
  },

  // Proteger página - redirige se não autenticado
  requireAuth() {
    if (!this.isAuthenticated()) {
      window.location.href = '/login.html';
      return false;
    }
    return true;
  },

  // Proteger página de admin
  requireAdmin() {
    if (!this.requireAuth()) return false;
    if (!this.isAdmin()) {
      window.location.href = '/login.html';
      return false;
    }
    return true;
  },

  // Proteger página de condómino
  requireCondomino() {
    if (!this.requireAuth()) return false;
    if (!this.isCondomino()) {
      window.location.href = '/login.html';
      return false;
    }
    return true;
  },

  // Obter iniciais do nome (para avatar)
  getIniciais() {
    const user = this.getUtilizador();
    if (!user || !user.nome) return '?';
    const partes = user.nome.split(' ');
    if (partes.length >= 2) {
      return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
    }
    return partes[0][0].toUpperCase();
  }
};
