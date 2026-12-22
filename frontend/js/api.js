// ─── Configuração ───────────────────────────────────────────────────────────

// Em desenvolvimento a API corre na porta 5000; publicado, no mesmo domínio
const API_URL = ['localhost', '127.0.0.1'].includes(window.location.hostname)
  ? 'http://localhost:5000/api'
  : '/api';

// ─── Classe de erro personalizada com campos ────────────────────────────────

class ApiError extends Error {
  constructor(message, campos = {}) {
    super(message);
    this.campos = campos; // { nome: "mensagem", email: "mensagem" }
  }
}

// ─── Função genérica para pedidos à API ─────────────────────────────────────

async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('token');

  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  };

  // Adicionar token JWT se existir
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }

  // Se o body for FormData (upload), remover Content-Type para o browser definir
  if (options.body instanceof FormData) {
    delete config.headers['Content-Type'];
  }

  try {
    const response = await fetch(`${API_URL}${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
      // Se o token expirou, redirigir para login
      // (no próprio login, 401 significa credenciais erradas)
      if (response.status === 401 && endpoint !== '/auth/login') {
        localStorage.removeItem('token');
        localStorage.removeItem('utilizador');
        window.location.href = '/login.html';
        return;
      }

      // Construir mensagem de erro legível
      let mensagem = data.erro || 'Erro desconhecido.';

      // Se há erros por campo, juntá-los à mensagem
      if (data.campos) {
        const lista = Object.values(data.campos).join(' ');
        mensagem = lista || mensagem;
      }

      const erro = new ApiError(mensagem, data.campos || {});
      throw erro;
    }

    return data;
  } catch (erro) {
    if (erro instanceof ApiError) throw erro;
    if (erro.message === 'Failed to fetch') {
      throw new ApiError('Não foi possível ligar ao servidor. Verifique se o backend está a correr.');
    }
    throw erro;
  }
}

// ─── Métodos HTTP simplificados ─────────────────────────────────────────────

const api = {
  get: (endpoint) => apiRequest(endpoint, { method: 'GET' }),

  post: (endpoint, body) => apiRequest(endpoint, {
    method: 'POST',
    body: JSON.stringify(body)
  }),

  put: (endpoint, body) => apiRequest(endpoint, {
    method: 'PUT',
    body: JSON.stringify(body)
  }),

  delete: (endpoint) => apiRequest(endpoint, { method: 'DELETE' }),

  // Para uploads de ficheiros (comprovativos)
  upload: (endpoint, formData, method = 'POST') => apiRequest(endpoint, {
    method,
    body: formData
  })
};
