// Lógica principal do FrontEnd - Academia IronPulse Fitness

const DIAS_ORDEM = [
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
  'Domingo',
];

const state = {
  alunos: [],
  exercicios: [],
  fichas: [],
};

// Utilitário para evitar XSS ao inserir texto dinâmico em templates HTML
function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatarData(isoDate) {
  if (!isoDate) return '-';
  const datePart = String(isoDate).split('T')[0];
  const [ano, mes, dia] = datePart.split('-');
  if (!ano || !mes || !dia) return datePart;
  return `${dia}/${mes}/${ano}`;
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3500);
}

// =============================================================================
// Status da API & KPIs
// =============================================================================
async function verificarConexaoApi() {
  const badge = document.getElementById('apiStatusBadge');
  const text = document.getElementById('apiStatusText');
  try {
    await window.Api.verificarSaude();
    badge.classList.remove('offline');
    badge.classList.add('online');
    text.textContent = 'Online';
  } catch (_err) {
    badge.classList.remove('online');
    badge.classList.add('offline');
    text.textContent = 'API Offline';
  }
}

function atualizarEstatisticas() {
  const totalAlunos = state.alunos.length;
  const ativos = state.alunos.filter((a) => a.status_mensalidade === 'ativa').length;
  const pendentes = state.alunos.filter((a) => a.status_mensalidade === 'pendente').length;

  document.getElementById('statTotalAlunos').textContent = totalAlunos;
  document.getElementById('statAlunosAtivos').textContent = ativos;
  document.getElementById('statAlunosPendentes').textContent = pendentes;
  document.getElementById('statTotalExercicios').textContent = state.exercicios.length;
}

// =============================================================================
// Navegação por Abas
// =============================================================================
function configurarAbas() {
  const buttons = document.querySelectorAll('.tab-btn');
  const panels = document.querySelectorAll('.tab-panel');

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;

      buttons.forEach((b) => b.classList.remove('active'));
      panels.forEach((p) => p.classList.remove('active'));

      btn.classList.add('active');
      document.getElementById(`tab-${target}`).classList.add('active');
    });
  });
}

// =============================================================================
// Carregamento de Dados
// =============================================================================
async function carregarAlunos() {
  state.alunos = await window.Api.listarAlunos();
  renderizarAlunos();
  preencherSelectsAlunos();
  atualizarEstatisticas();
}

async function carregarExercicios() {
  state.exercicios = await window.Api.listarExercicios();
  renderizarExercicios();
  preencherSelectExercicios();
  atualizarEstatisticas();
}

async function carregarFichas() {
  const alunoId = document.getElementById('filtroFichaAluno').value;
  const diaSemana = document.getElementById('filtroFichaDia').value;
  state.fichas = await window.Api.listarFichas({ alunoId, diaSemana });
  renderizarFichas();
}

async function carregarTudo() {
  await verificarConexaoApi();
  try {
    await Promise.all([carregarAlunos(), carregarExercicios()]);
    await carregarFichas();
  } catch (err) {
    showToast(`Erro ao carregar dados: ${err.message}`, 'error');
  }
}

// =============================================================================
// Módulo: Alunos
// =============================================================================
function renderizarAlunos() {
  const tbody = document.getElementById('alunosTableBody');
  const busca = document.getElementById('buscaAluno').value.trim().toLowerCase();
  const filtroStatus = document.getElementById('filtroStatusAluno').value;

  const filtrados = state.alunos.filter((aluno) => {
    const matchBusca =
      !busca ||
      aluno.nome.toLowerCase().includes(busca) ||
      aluno.email.toLowerCase().includes(busca);
    const matchStatus = !filtroStatus || aluno.status_mensalidade === filtroStatus;
    return matchBusca && matchStatus;
  });

  if (filtrados.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-state">Nenhum aluno encontrado.</td></tr>';
    return;
  }

  tbody.innerHTML = filtrados
    .map(
      (aluno) => `
      <tr>
        <td>
          <strong>${escapeHtml(aluno.nome)}</strong>
          <span class="sub-text">${escapeHtml(aluno.email)}</span>
        </td>
        <td>${escapeHtml(aluno.telefone || '-')}</td>
        <td>
          <span class="pill pill-${escapeHtml(aluno.status_mensalidade)}">
            ${escapeHtml(aluno.status_mensalidade)}
          </span>
        </td>
        <td>${formatarData(aluno.data_matricula)}</td>
        <td class="text-right">
          <div class="actions-cell">
            <button type="button" class="btn btn-sm btn-edit" data-action="editar-aluno" data-id="${aluno.id}">
              Editar
            </button>
            <button type="button" class="btn btn-sm btn-delete" data-action="excluir-aluno" data-id="${aluno.id}">
              Excluir
            </button>
          </div>
        </td>
      </tr>
    `
    )
    .join('');
}

function preencherSelectsAlunos() {
  const selectForm = document.getElementById('fichaAluno');
  const selectFiltro = document.getElementById('filtroFichaAluno');

  const valorAtualForm = selectForm.value;
  const valorAtualFiltro = selectFiltro.value;

  const options = state.alunos
    .map(
      (a) =>
        `<option value="${a.id}">${escapeHtml(a.nome)} (${escapeHtml(a.status_mensalidade)})</option>`
    )
    .join('');

  selectForm.innerHTML = `<option value="">Selecione um aluno...</option>${options}`;
  selectFiltro.innerHTML = `<option value="">Todos os alunos</option>${options}`;

  if (valorAtualForm) selectForm.value = valorAtualForm;
  if (valorAtualFiltro) selectFiltro.value = valorAtualFiltro;
}

function resetarFormularioAluno() {
  document.getElementById('alunoForm').reset();
  document.getElementById('alunoId').value = '';
  document.getElementById('alunoFormTitle').textContent = 'Cadastrar Aluno';
  document.getElementById('alunoSubmitBtn').textContent = 'Salvar Aluno';
  document.getElementById('alunoCancelBtn').classList.add('hidden');
}

function preencherFormularioAluno(id) {
  const aluno = state.alunos.find((a) => a.id === id);
  if (!aluno) return;

  document.getElementById('alunoId').value = aluno.id;
  document.getElementById('alunoNome').value = aluno.nome;
  document.getElementById('alunoEmail').value = aluno.email;
  document.getElementById('alunoTelefone').value = aluno.telefone || '';
  document.getElementById('alunoStatus').value = aluno.status_mensalidade;
  document.getElementById('alunoDataMatricula').value = aluno.data_matricula
    ? String(aluno.data_matricula).split('T')[0]
    : '';

  document.getElementById('alunoFormTitle').textContent = 'Editar Aluno';
  document.getElementById('alunoSubmitBtn').textContent = 'Atualizar Aluno';
  document.getElementById('alunoCancelBtn').classList.remove('hidden');
}

function configurarEventosAlunos() {
  document.getElementById('alunoForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('alunoId').value;

    const payload = {
      nome: document.getElementById('alunoNome').value.trim(),
      email: document.getElementById('alunoEmail').value.trim(),
      telefone: document.getElementById('alunoTelefone').value.trim() || null,
      status_mensalidade: document.getElementById('alunoStatus').value,
      data_matricula: document.getElementById('alunoDataMatricula').value || null,
    };

    try {
      if (id) {
        await window.Api.atualizarAluno(id, payload);
        showToast('Aluno atualizado com sucesso!');
      } else {
        await window.Api.criarAluno(payload);
        showToast('Aluno cadastrado com sucesso!');
      }
      resetarFormularioAluno();
      await carregarAlunos();
      await carregarFichas();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('alunoCancelBtn').addEventListener('click', resetarFormularioAluno);
  document.getElementById('buscaAluno').addEventListener('input', renderizarAlunos);
  document.getElementById('filtroStatusAluno').addEventListener('change', renderizarAlunos);

  document.getElementById('alunosTableBody').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;

    const id = Number(btn.dataset.id);
    if (btn.dataset.action === 'editar-aluno') {
      preencherFormularioAluno(id);
    } else if (btn.dataset.action === 'excluir-aluno') {
      if (!confirm('Deseja excluir este aluno? Suas fichas de treino também serão removidas.')) {
        return;
      }
      try {
        await window.Api.excluirAluno(id);
        showToast('Aluno excluído.');
        await carregarAlunos();
        await carregarFichas();
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  });
}

// =============================================================================
// Módulo: Exercícios
// =============================================================================
function renderizarExercicios() {
  const tbody = document.getElementById('exerciciosTableBody');
  const filtroGrupo = document.getElementById('filtroGrupoExercicio').value;

  const filtrados = state.exercicios.filter(
    (ex) => !filtroGrupo || ex.grupo_muscular === filtroGrupo
  );

  if (filtrados.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="4" class="empty-state">Nenhum exercício encontrado.</td></tr>';
    return;
  }

  tbody.innerHTML = filtrados
    .map(
      (ex) => `
      <tr>
        <td>
          <strong>${escapeHtml(ex.nome)}</strong>
          ${ex.descricao ? `<span class="sub-text">${escapeHtml(ex.descricao)}</span>` : ''}
        </td>
        <td><span class="pill pill-grupo">${escapeHtml(ex.grupo_muscular)}</span></td>
        <td>${escapeHtml(ex.equipamento || '-')}</td>
        <td class="text-right">
          <div class="actions-cell">
            <button type="button" class="btn btn-sm btn-edit" data-action="editar-exercicio" data-id="${ex.id}">
              Editar
            </button>
            <button type="button" class="btn btn-sm btn-delete" data-action="excluir-exercicio" data-id="${ex.id}">
              Excluir
            </button>
          </div>
        </td>
      </tr>
    `
    )
    .join('');
}

function preencherSelectExercicios() {
  const select = document.getElementById('fichaExercicio');
  const valorAtual = select.value;

  const options = state.exercicios
    .map(
      (ex) =>
        `<option value="${ex.id}">${escapeHtml(ex.nome)} — ${escapeHtml(ex.grupo_muscular)}</option>`
    )
    .join('');

  select.innerHTML = `<option value="">Selecione um exercício...</option>${options}`;
  if (valorAtual) select.value = valorAtual;
}

function resetarFormularioExercicio() {
  document.getElementById('exercicioForm').reset();
  document.getElementById('exercicioId').value = '';
  document.getElementById('exercicioFormTitle').textContent = 'Cadastrar Exercício';
  document.getElementById('exercicioSubmitBtn').textContent = 'Salvar Exercício';
  document.getElementById('exercicioCancelBtn').classList.add('hidden');
}

function preencherFormularioExercicio(id) {
  const ex = state.exercicios.find((item) => item.id === id);
  if (!ex) return;

  document.getElementById('exercicioId').value = ex.id;
  document.getElementById('exercicioNome').value = ex.nome;
  document.getElementById('exercicioGrupo').value = ex.grupo_muscular;
  document.getElementById('exercicioEquipamento').value = ex.equipamento || '';
  document.getElementById('exercicioDescricao').value = ex.descricao || '';

  document.getElementById('exercicioFormTitle').textContent = 'Editar Exercício';
  document.getElementById('exercicioSubmitBtn').textContent = 'Atualizar Exercício';
  document.getElementById('exercicioCancelBtn').classList.remove('hidden');
}

function configurarEventosExercicios() {
  document.getElementById('exercicioForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('exercicioId').value;

    const payload = {
      nome: document.getElementById('exercicioNome').value.trim(),
      grupo_muscular: document.getElementById('exercicioGrupo').value,
      equipamento: document.getElementById('exercicioEquipamento').value.trim() || null,
      descricao: document.getElementById('exercicioDescricao').value.trim() || null,
    };

    try {
      if (id) {
        await window.Api.atualizarExercicio(id, payload);
        showToast('Exercício atualizado com sucesso!');
      } else {
        await window.Api.criarExercicio(payload);
        showToast('Exercício cadastrado com sucesso!');
      }
      resetarFormularioExercicio();
      await carregarExercicios();
      await carregarFichas();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document
    .getElementById('exercicioCancelBtn')
    .addEventListener('click', resetarFormularioExercicio);
  document
    .getElementById('filtroGrupoExercicio')
    .addEventListener('change', renderizarExercicios);

  document.getElementById('exerciciosTableBody').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;

    const id = Number(btn.dataset.id);
    if (btn.dataset.action === 'editar-exercicio') {
      preencherFormularioExercicio(id);
    } else if (btn.dataset.action === 'excluir-exercicio') {
      if (!confirm('Deseja excluir este exercício? Ele será removido das fichas vinculadas.')) {
        return;
      }
      try {
        await window.Api.excluirExercicio(id);
        showToast('Exercício excluído.');
        await carregarExercicios();
        await carregarFichas();
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  });
}

// =============================================================================
// Módulo: Fichas de Treino Semanais
// =============================================================================
function isTempoZerado(tempo) {
  const texto = tempo ? String(tempo).trim() : '';
  if (!texto) return true;
  if (/^0+([.,]0+)?(\s*(s|seg|segundos?|m|min|minutos?|h|hr|horas?))?$/i.test(texto)) {
    return true;
  }
  return /^0+(:0+)+$/.test(texto);
}

function renderizarFichas() {
  const container = document.getElementById('fichasContainer');

  if (state.fichas.length === 0) {
    container.innerHTML =
      '<p class="empty-state">Nenhum treino vinculado para o filtro selecionado.</p>';
    return;
  }

  // Agrupa por dia da semana mantendo a ordem Segunda -> Domingo
  const agrupado = {};
  DIAS_ORDEM.forEach((dia) => {
    agrupado[dia] = [];
  });

  state.fichas.forEach((item) => {
    if (!agrupado[item.dia_semana]) agrupado[item.dia_semana] = [];
    agrupado[item.dia_semana].push(item);
  });

  const html = DIAS_ORDEM.filter((dia) => agrupado[dia].length > 0)
    .map((dia) => {
      const itensHtml = agrupado[dia]
        .map((ficha) => {
          const carga = Number(ficha.carga_kg || 0);
          const tempoTexto = ficha.tempo ? String(ficha.tempo).trim() : '';
          const exibirCarga = carga > 0;
          const exibirTempo = !isTempoZerado(tempoTexto);

          return `
          <div class="workout-item">
            <div class="workout-info">
              <h4>${escapeHtml(ficha.exercicio_nome)}</h4>
              <div class="workout-meta">
                <span>Aluno: <strong>${escapeHtml(ficha.aluno_nome)}</strong></span>
                <span>Grupo: <strong>${escapeHtml(ficha.grupo_muscular)}</strong></span>
                <span>Séries: <strong>${ficha.series}x${escapeHtml(ficha.repeticoes)}</strong></span>
                ${exibirCarga ? `<span>Carga: <strong>${carga} kg</strong></span>` : ''}
                ${exibirTempo ? `<span>Tempo: <strong>${escapeHtml(tempoTexto)}</strong></span>` : ''}
              </div>
              ${
                ficha.observacoes
                  ? `<p class="workout-obs">Obs: ${escapeHtml(ficha.observacoes)}</p>`
                  : ''
              }
            </div>
            <div class="actions-cell">
              <button type="button" class="btn btn-sm btn-edit" data-action="editar-ficha" data-id="${ficha.id}">
                Editar
              </button>
              <button type="button" class="btn btn-sm btn-delete" data-action="excluir-ficha" data-id="${ficha.id}">
                Remover
              </button>
            </div>
          </div>
        `;
        })
        .join('');

      return `
        <div class="day-group">
          <div class="day-group-header">
            <h3>${escapeHtml(dia)}</h3>
            <span class="badge-outline">${agrupado[dia].length} exercício(s)</span>
          </div>
          <div class="day-items">${itensHtml}</div>
        </div>
      `;
    })
    .join('');

  container.innerHTML = html;
}

function resetarFormularioFicha() {
  document.getElementById('fichaForm').reset();
  document.getElementById('fichaId').value = '';
  document.getElementById('fichaSeries').value = 1;
  document.getElementById('fichaRepeticoes').value = '';
  document.getElementById('fichaCarga').value = 0;
  document.getElementById('fichaTempo').value = '';
  document.getElementById('fichaFormTitle').textContent = 'Montar Ficha de Treino';
  document.getElementById('fichaSubmitBtn').textContent = 'Adicionar à Ficha';
  document.getElementById('fichaCancelBtn').classList.add('hidden');
}

function preencherFormularioFicha(id) {
  const ficha = state.fichas.find((f) => f.id === id);
  if (!ficha) return;

  document.getElementById('fichaId').value = ficha.id;
  document.getElementById('fichaAluno').value = ficha.aluno_id;
  document.getElementById('fichaDia').value = ficha.dia_semana;
  document.getElementById('fichaExercicio').value = ficha.exercicio_id;
  document.getElementById('fichaSeries').value = ficha.series;
  document.getElementById('fichaRepeticoes').value = ficha.repeticoes;
  document.getElementById('fichaCarga').value = Number(ficha.carga_kg || 0);
  document.getElementById('fichaTempo').value = isTempoZerado(ficha.tempo) ? '' : ficha.tempo;
  document.getElementById('fichaObservacoes').value = ficha.observacoes || '';

  document.getElementById('fichaFormTitle').textContent = 'Editar Item da Ficha';
  document.getElementById('fichaSubmitBtn').textContent = 'Atualizar Ficha';
  document.getElementById('fichaCancelBtn').classList.remove('hidden');
}

function configurarEventosFichas() {
  document.getElementById('fichaForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('fichaId').value;

    const payload = {
      aluno_id: Number(document.getElementById('fichaAluno').value),
      dia_semana: document.getElementById('fichaDia').value,
      exercicio_id: Number(document.getElementById('fichaExercicio').value),
      series: Number(document.getElementById('fichaSeries').value),
      repeticoes: document.getElementById('fichaRepeticoes').value.trim(),
      carga_kg: Number(document.getElementById('fichaCarga').value || 0),
      tempo: document.getElementById('fichaTempo').value.trim() || '0',
      observacoes: document.getElementById('fichaObservacoes').value.trim() || null,
    };

    try {
      if (id) {
        await window.Api.atualizarFicha(id, payload);
        showToast('Ficha de treino atualizada!');
      } else {
        await window.Api.criarFicha(payload);
        showToast('Exercício adicionado à ficha semanal!');
      }
      const alunoSelecionado = document.getElementById('fichaAluno').value;
      resetarFormularioFicha();
      // Mantém o aluno selecionado no formulário para agilizar montagem sequencial
      if (!id && alunoSelecionado) {
        document.getElementById('fichaAluno').value = alunoSelecionado;
      }
      await carregarFichas();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('fichaCancelBtn').addEventListener('click', resetarFormularioFicha);
  document.getElementById('filtroFichaAluno').addEventListener('change', carregarFichas);
  document.getElementById('filtroFichaDia').addEventListener('change', carregarFichas);

  document.getElementById('fichasContainer').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;

    const id = Number(btn.dataset.id);
    if (btn.dataset.action === 'editar-ficha') {
      preencherFormularioFicha(id);
    } else if (btn.dataset.action === 'excluir-ficha') {
      if (!confirm('Remover este exercício da ficha do aluno?')) return;
      try {
        await window.Api.excluirFicha(id);
        showToast('Exercício removido da ficha.');
        await carregarFichas();
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  });
}

// =============================================================================
// Login e Inicialização
// =============================================================================
const AUTH_STORAGE_KEY = 'ironpulse_autenticado';

function mostrarPainel() {
  document.getElementById('loginScreen').classList.add('hidden');
  document.getElementById('appTopbar').classList.remove('hidden');
  document.getElementById('appMainContent').classList.remove('hidden');
}

function configurarLogin() {
  const form = document.getElementById('loginForm');
  const passwordInput = document.getElementById('loginPassword');
  const errorEl = document.getElementById('loginError');
  const submitBtn = document.getElementById('loginSubmitBtn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.classList.add('hidden');
    errorEl.textContent = '';

    const senha = passwordInput.value;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Verificando...';

    try {
      await window.Api.login(senha);
      sessionStorage.setItem(AUTH_STORAGE_KEY, 'true');
      passwordInput.value = '';
      mostrarPainel();
      await carregarTudo();
    } catch (err) {
      errorEl.textContent = err.message || 'Não foi possível validar a senha.';
      errorEl.classList.remove('hidden');
      passwordInput.value = '';
      passwordInput.focus();
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Entrar';
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  configurarAbas();
  configurarEventosAlunos();
  configurarEventosExercicios();
  configurarEventosFichas();
  configurarLogin();

  if (sessionStorage.getItem(AUTH_STORAGE_KEY) === 'true') {
    mostrarPainel();
    carregarTudo();
  }
});
