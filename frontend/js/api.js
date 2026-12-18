// Camada de comunicação HTTP com a API usando fetch() puro. Cria requests

const BASE_URL = window.APP_CONFIG.API_BASE_URL;

async function request(endpoint, options = {}) {
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, config);

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const mensagem = (data && data.erro) || `Erro HTTP ${response.status}`;
    throw new Error(mensagem);
  }

  return data;
}

window.Api = {
  verificarSaude: () => request('/health'),
  login: (senha) =>
    request('/login', { method: 'POST', body: JSON.stringify({ senha }) }),

  // Alunos
  listarAlunos: (status = '') => {
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    return request(`/alunos${query}`);
  },
  criarAluno: (payload) =>
    request('/alunos', { method: 'POST', body: JSON.stringify(payload) }),
  atualizarAluno: (id, payload) =>
    request(`/alunos/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  excluirAluno: (id) => request(`/alunos/${id}`, { method: 'DELETE' }),

  // Exercícios
  listarExercicios: (grupo = '') => {
    const query = grupo ? `?grupo_muscular=${encodeURIComponent(grupo)}` : '';
    return request(`/exercicios${query}`);
  },
  criarExercicio: (payload) =>
    request('/exercicios', { method: 'POST', body: JSON.stringify(payload) }),
  atualizarExercicio: (id, payload) =>
    request(`/exercicios/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  excluirExercicio: (id) => request(`/exercicios/${id}`, { method: 'DELETE' }),

  // Fichas de treino
  listarFichas: ({ alunoId = '', diaSemana = '' } = {}) => {
    const params = new URLSearchParams();
    if (alunoId) params.set('aluno_id', alunoId);
    if (diaSemana) params.set('dia_semana', diaSemana);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return request(`/fichas${qs}`);
  },
  criarFicha: (payload) =>
    request('/fichas', { method: 'POST', body: JSON.stringify(payload) }),
  atualizarFicha: (id, payload) =>
    request(`/fichas/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  excluirFicha: (id) => request(`/fichas/${id}`, { method: 'DELETE' }),
};
