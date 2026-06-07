/* ============================================
   CONTROLCASH — App.js
   Gestão Financeira Pessoal
   ============================================ */

'use strict';

/* ── STORAGE ── */
const DB = {
  get: (key) => {
    try { return JSON.parse(localStorage.getItem(`cc_${key}`)) ?? []; }
    catch { return []; }
  },
  set: (key, val) => {
    try { localStorage.setItem(`cc_${key}`, JSON.stringify(val)); }
    catch { console.error('Storage error'); }
  }
};

/* ── STATE ── */
const state = {
  transacoes: DB.get('transacoes'),
  metas:      DB.get('metas'),
  currentPage: 'dashboard',
  filterType: 'todas',
  searchQuery: '',
  editId: null,
  editMetaId: null,
  activeType: 'receita',
  fluxoChart: null,
  categoriaChart: null,
  evolucaoChart: null,
  categoriaBarChart: null,
};

/* ── CATEGORIES ── */
const CATS = {
  receita: [
    { id: 'salario',     label: 'Salário',           emoji: '💼' },
    { id: 'freelance',   label: 'Freelance',          emoji: '💻' },
    { id: 'investimento',label: 'Investimento',       emoji: '📈' },
    { id: 'bonus',       label: 'Bônus',              emoji: '🎁' },
    { id: 'aluguel',     label: 'Aluguel recebido',   emoji: '🏠' },
    { id: 'outros_r',    label: 'Outros',             emoji: '💰' },
  ],
  despesa: [
    { id: 'moradia',     label: 'Moradia',            emoji: '🏠' },
    { id: 'alimentacao', label: 'Alimentação',         emoji: '🍕' },
    { id: 'transporte',  label: 'Transporte',          emoji: '🚌' },
    { id: 'saude',       label: 'Saúde',              emoji: '❤️' },
    { id: 'educacao',    label: 'Educação',            emoji: '📚' },
    { id: 'lazer',       label: 'Lazer',              emoji: '🎮' },
    { id: 'vestuario',   label: 'Vestuário',           emoji: '👕' },
    { id: 'tecnologia',  label: 'Tecnologia',          emoji: '📱' },
    { id: 'assinaturas', label: 'Assinaturas',         emoji: '📺' },
    { id: 'outros_d',    label: 'Outros',             emoji: '💸' },
  ]
};

/* ── UTILS ── */
const uid  = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fmtBRL = (n) => new Intl.NumberFormat('pt-BR', { style:'currency', currency:'BRL' }).format(n || 0);
const fmtDate = (d) => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR');
const parseBRL = (s) => {
  if (!s) return 0;
  const cleaned = String(s).replace(/[^\d,\.]/g, '').replace(',', '.');
  const val = parseFloat(cleaned);
  return isNaN(val) ? 0 : val;
};
const getMonthYear = (d) => { const dt = new Date(d + 'T12:00:00'); return `${dt.getMonth()}-${dt.getFullYear()}`; };
const currentMonth = () => { const n = new Date(); return `${n.getMonth()}-${n.getFullYear()}`; };

function getCatInfo(type, id) {
  const list = CATS[type] || [];
  return list.find(c => c.id === id) || { label: id || 'Geral', emoji: type === 'receita' ? '💰' : '💸' };
}

/* ============================================
   NAVIGATION
   ============================================ */
function navigateTo(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => {
    n.classList.remove('active');
    n.removeAttribute('aria-current');
  });

  const target = document.getElementById(`page-${page}`);
  if (target) {
    target.classList.add('active');
    state.currentPage = page;
  }

  const navBtn = document.querySelector(`.nav-item[data-page="${page}"]`);
  if (navBtn) {
    navBtn.classList.add('active');
    navBtn.setAttribute('aria-current', 'page');
  }

  const titles = {
    dashboard:  'Dashboard',
    transacoes: 'Transações',
    receitas:   'Receitas',
    despesas:   'Despesas',
    metas:      'Metas',
    relatorios: 'Relatórios',
  };
  document.getElementById('pageTitle').textContent = titles[page] || page;

  // Close sidebar on mobile
  if (window.innerWidth < 900) closeSidebar();

  // Render page
  renderPage(page);
}

function renderPage(page) {
  switch (page) {
    case 'dashboard':  renderDashboard(); break;
    case 'transacoes': renderTransacoes(); break;
    case 'receitas':   renderReceitas(); break;
    case 'despesas':   renderDespesas(); break;
    case 'metas':      renderMetas(); break;
    case 'relatorios': renderRelatorios(); break;
  }
}

/* ============================================
   DASHBOARD
   ============================================ */
function renderDashboard() {
  const now  = currentMonth();
  const all  = state.transacoes;
  const mes  = all.filter(t => getMonthYear(t.data) === now);

  const receitas = mes.filter(t => t.type === 'receita').reduce((s,t) => s + t.valor, 0);
  const despesas = mes.filter(t => t.type === 'despesa').reduce((s,t) => s + t.valor, 0);
  const saldo    = all.reduce((s,t) => t.type === 'receita' ? s + t.valor : s - t.valor, 0);
  const economia = receitas > 0 ? Math.max(0, ((receitas - despesas) / receitas) * 100) : 0;

  document.getElementById('kpiSaldo').textContent  = fmtBRL(saldo);
  document.getElementById('kpiReceitas').textContent = fmtBRL(receitas);
  document.getElementById('kpiDespesas').textContent = fmtBRL(despesas);
  document.getElementById('kpiEconomia').textContent = `${economia.toFixed(1)}%`;

  document.getElementById('kpiReceitasTrend').innerHTML = `<span>${mes.filter(t=>t.type==='receita').length} transações</span>`;
  document.getElementById('kpiDespesasTrend').innerHTML = `<span>${mes.filter(t=>t.type==='despesa').length} transações</span>`;
  document.getElementById('kpiEconomiaTrend').innerHTML = `<span>do total recebido</span>`;

  const saldoEl = document.getElementById('kpiSaldo');
  saldoEl.className = 'kpi-value' + (saldo >= 0 ? '' : ' kpi-negative');

  const economiaEl = document.getElementById('kpiEconomia');
  economiaEl.className = 'kpi-value' + (economia >= 30 ? ' kpi-positive' : economia < 10 ? ' kpi-negative' : '');

  // Date
  document.getElementById('currentDate').textContent = new Date().toLocaleDateString('pt-BR', { weekday:'long', day:'2-digit', month:'long', year:'numeric' });

  renderFluxoChart();
  renderCategoriaChart();
  renderRecentTransactions();
  updateBadge();
}

function renderRecentTransactions() {
  const container = document.getElementById('recentTransactions');
  const recent = [...state.transacoes].sort((a,b) => new Date(b.data) - new Date(a.data)).slice(0,6);

  if (!recent.length) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">💳</div><p>Nenhuma transação ainda</p><button class="btn-primary btn-sm" id="btnEmptyDash">Adicionar transação</button></div>`;
    document.getElementById('btnEmptyDash')?.addEventListener('click', () => openModal('receita'));
    return;
  }
  container.innerHTML = recent.map(renderTxItem).join('');
  attachTxListeners(container);
}

function renderTxItem(tx) {
  const cat = getCatInfo(tx.type, tx.categoria);
  return `
    <div class="tx-item" data-id="${tx.id}" role="listitem">
      <div class="tx-icon ${tx.type}">${cat.emoji}</div>
      <div class="tx-info">
        <div class="tx-desc">${escHtml(tx.descricao)}</div>
        <div class="tx-meta">${cat.label} · ${fmtDate(tx.data)}</div>
      </div>
      <span class="tx-amount ${tx.type}">${tx.type === 'receita' ? '+' : '-'}${fmtBRL(tx.valor)}</span>
      <div class="tx-actions">
        <button class="btn-tx-action edit" data-id="${tx.id}" aria-label="Editar">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button class="btn-tx-action delete" data-id="${tx.id}" aria-label="Excluir">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
        </button>
      </div>
    </div>`;
}

function attachTxListeners(container) {
  container.querySelectorAll('.btn-tx-action.edit').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const tx = state.transacoes.find(t => t.id === btn.dataset.id);
      if (tx) openModal(tx.type, tx);
    });
  });
  container.querySelectorAll('.btn-tx-action.delete').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteTransaction(btn.dataset.id);
    });
  });
}

/* ── FLUXO CHART ── */
function renderFluxoChart() {
  const ctx = document.getElementById('fluxoChart');
  if (!ctx) return;

  const months = getLast6Months();
  const labels = months.map(m => m.label);
  const recData = months.map(m => state.transacoes.filter(t => t.type === 'receita' && getMonthYear(t.data) === m.key).reduce((s,t)=>s+t.valor,0));
  const desData = months.map(m => state.transacoes.filter(t => t.type === 'despesa' && getMonthYear(t.data) === m.key).reduce((s,t)=>s+t.valor,0));

  if (state.fluxoChart) state.fluxoChart.destroy();

  state.fluxoChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Receitas',
          data: recData,
          borderColor: '#00d68f',
          backgroundColor: 'rgba(0,214,143,0.08)',
          fill: true,
          tension: 0.45,
          pointBackgroundColor: '#00d68f',
          pointRadius: 4,
          pointHoverRadius: 6,
          borderWidth: 2,
        },
        {
          label: 'Despesas',
          data: desData,
          borderColor: '#ff4d6a',
          backgroundColor: 'rgba(255,77,106,0.06)',
          fill: true,
          tension: 0.45,
          pointBackgroundColor: '#ff4d6a',
          pointRadius: 4,
          pointHoverRadius: 6,
          borderWidth: 2,
        }
      ]
    },
    options: chartDefaults()
  });
}

/* ── CATEGORIA CHART (Donut) ── */
function renderCategoriaChart() {
  const ctx = document.getElementById('categoriaChart');
  if (!ctx) return;

  const now = currentMonth();
  const despMes = state.transacoes.filter(t => t.type === 'despesa' && getMonthYear(t.data) === now);
  const totalDesp = despMes.reduce((s,t)=>s+t.valor,0);

  const grouped = {};
  despMes.forEach(t => {
    const k = t.categoria || 'outros_d';
    grouped[k] = (grouped[k] || 0) + t.valor;
  });

  const entries = Object.entries(grouped).sort((a,b) => b[1]-a[1]).slice(0,6);
  const colors = ['#00d68f','#0095ff','#8b5cf6','#ffb224','#22d3ee','#ff4d6a'];

  if (state.categoriaChart) state.categoriaChart.destroy();

  document.getElementById('donutCenter').querySelector('.donut-value').textContent = totalDesp > 0 ? fmtBRL(totalDesp) : '—';

  const legend = document.getElementById('donutLegend');
  if (!entries.length) {
    legend.innerHTML = `<p style="font-size:.75rem;color:var(--text-tertiary);text-align:center;padding:12px 0">Sem despesas este mês</p>`;
    if (state.categoriaChart) state.categoriaChart.destroy();
    return;
  }

  legend.innerHTML = entries.map(([id, val], i) => {
    const cat = getCatInfo('despesa', id);
    return `<div class="donut-legend-item">
      <div class="donut-legend-dot" style="background:${colors[i]}"></div>
      <span class="donut-legend-label">${cat.label}</span>
      <span class="donut-legend-val">${fmtBRL(val)}</span>
    </div>`;
  }).join('');

  state.categoriaChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: entries.map(([id]) => getCatInfo('despesa', id).label),
      datasets: [{ data: entries.map(([,v])=>v), backgroundColor: colors, borderWidth: 0, hoverOffset: 6 }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      cutout: '70%',
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${fmtBRL(ctx.raw)}`
          },
          backgroundColor: '#16161f',
          borderColor: 'rgba(255,255,255,0.12)',
          borderWidth: 1,
          titleColor: '#f0f0f8',
          bodyColor: '#8888aa',
          padding: 10,
        }
      }
    }
  });
}

/* ============================================
   TRANSAÇÕES PAGE
   ============================================ */
function renderTransacoes() {
  const container = document.getElementById('allTransactions');
  let list = [...state.transacoes].sort((a,b) => new Date(b.data) - new Date(a.data));

  if (state.filterType !== 'todas') list = list.filter(t => t.type === state.filterType);
  if (state.searchQuery) {
    const q = state.searchQuery.toLowerCase();
    list = list.filter(t => t.descricao.toLowerCase().includes(q) || (t.nota||'').toLowerCase().includes(q));
  }

  if (!list.length) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">🔍</div><p>${state.searchQuery ? 'Nenhum resultado para "'+escHtml(state.searchQuery)+'"' : 'Nenhuma transação ainda'}</p></div>`;
    return;
  }
  container.innerHTML = list.map(renderTxItem).join('');
  attachTxListeners(container);
  updateBadge();
}

/* ============================================
   RECEITAS / DESPESAS PAGES
   ============================================ */
function renderReceitas() {
  const list = state.transacoes.filter(t => t.type === 'receita').sort((a,b) => new Date(b.data) - new Date(a.data));
  const total = list.reduce((s,t) => s+t.valor, 0);
  const mes   = list.filter(t => getMonthYear(t.data) === currentMonth()).reduce((s,t) => s+t.valor, 0);

  document.getElementById('receitasStats').innerHTML = `
    <div class="stat-card"><div class="stat-label">Total Geral</div><div class="stat-value green">${fmtBRL(total)}</div></div>
    <div class="stat-card"><div class="stat-label">Este Mês</div><div class="stat-value green">${fmtBRL(mes)}</div></div>
    <div class="stat-card"><div class="stat-label">Qtd. Total</div><div class="stat-value">${list.length}</div></div>
  `;
  const container = document.getElementById('listReceitas');
  container.innerHTML = list.length ? list.map(renderTxItem).join('') : `<div class="empty-state"><div class="empty-icon">💰</div><p>Nenhuma receita registrada</p></div>`;
  attachTxListeners(container);
}

function renderDespesas() {
  const list = state.transacoes.filter(t => t.type === 'despesa').sort((a,b) => new Date(b.data) - new Date(a.data));
  const total = list.reduce((s,t) => s+t.valor, 0);
  const mes   = list.filter(t => getMonthYear(t.data) === currentMonth()).reduce((s,t) => s+t.valor, 0);

  document.getElementById('despesasStats').innerHTML = `
    <div class="stat-card"><div class="stat-label">Total Geral</div><div class="stat-value red">${fmtBRL(total)}</div></div>
    <div class="stat-card"><div class="stat-label">Este Mês</div><div class="stat-value red">${fmtBRL(mes)}</div></div>
    <div class="stat-card"><div class="stat-label">Qtd. Total</div><div class="stat-value">${list.length}</div></div>
  `;
  const container = document.getElementById('listDespesas');
  container.innerHTML = list.length ? list.map(renderTxItem).join('') : `<div class="empty-state"><div class="empty-icon">📊</div><p>Nenhuma despesa registrada</p></div>`;
  attachTxListeners(container);
}

/* ============================================
   METAS
   ============================================ */
function renderMetas() {
  const grid = document.getElementById('metasGrid');
  if (!state.metas.length) {
    grid.innerHTML = `<div class="empty-state card"><div class="empty-icon">🎯</div><p>Nenhuma meta criada ainda</p><button class="btn-primary btn-sm" id="btnEmptyMeta">Criar primeira meta</button></div>`;
    document.getElementById('btnEmptyMeta')?.addEventListener('click', () => openMetaModal());
    return;
  }
  grid.innerHTML = state.metas.map(renderMetaCard).join('');
  attachMetaListeners();
}

function renderMetaCard(meta) {
  const pct = meta.alvo > 0 ? Math.min(100, (meta.atual / meta.alvo) * 100) : 0;
  const fillClass = pct >= 100 ? 'done' : pct < 30 ? 'danger' : '';
  const deadlineStr = meta.deadline ? `Prazo: ${fmtDate(meta.deadline)}` : 'Sem prazo definido';

  return `
    <div class="meta-card" data-meta-id="${meta.id}">
      <div class="meta-header">
        <div class="meta-emoji">${meta.emoji || '🎯'}</div>
        <div class="meta-actions">
          <button class="btn-tx-action edit-meta" data-meta-id="${meta.id}" aria-label="Editar meta">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="btn-tx-action delete delete-meta" data-meta-id="${meta.id}" aria-label="Excluir meta">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
          </button>
        </div>
      </div>
      <div class="meta-title">${escHtml(meta.nome)}</div>
      <div class="meta-deadline">${deadlineStr}</div>
      <div class="progress-bar"><div class="progress-fill ${fillClass}" style="width:${pct}%"></div></div>
      <div class="meta-amounts">
        <span class="meta-atual">${fmtBRL(meta.atual)}</span>
        <span class="meta-pct">${pct.toFixed(0)}%</span>
        <span class="meta-total">${fmtBRL(meta.alvo)}</span>
      </div>
    </div>`;
}

function attachMetaListeners() {
  document.querySelectorAll('.edit-meta').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const meta = state.metas.find(m => m.id === btn.dataset.metaId);
      if (meta) openMetaModal(meta);
    });
  });
  document.querySelectorAll('.delete-meta').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      state.metas = state.metas.filter(m => m.id !== btn.dataset.metaId);
      DB.set('metas', state.metas);
      renderMetas();
      toast('Meta removida', 'info');
    });
  });
}

/* ============================================
   RELATÓRIOS
   ============================================ */
function renderRelatorios() {
  renderEvolucaoChart();
  renderCategoriaBarChart();
  renderReportSummary();
  renderTopGastos();
}

function renderEvolucaoChart() {
  const ctx = document.getElementById('evolucaoChart');
  if (!ctx) return;
  const months = getLast6Months();
  const labels = months.map(m => m.label);
  const saldos = months.map(m => {
    const rec = state.transacoes.filter(t => t.type==='receita' && getMonthYear(t.data)===m.key).reduce((s,t)=>s+t.valor,0);
    const des = state.transacoes.filter(t => t.type==='despesa' && getMonthYear(t.data)===m.key).reduce((s,t)=>s+t.valor,0);
    return rec - des;
  });

  if (state.evolucaoChart) state.evolucaoChart.destroy();
  state.evolucaoChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Saldo Mensal',
        data: saldos,
        backgroundColor: saldos.map(v => v >= 0 ? 'rgba(0,214,143,0.6)' : 'rgba(255,77,106,0.6)'),
        borderColor:     saldos.map(v => v >= 0 ? '#00d68f' : '#ff4d6a'),
        borderWidth: 1,
        borderRadius: 6,
        borderSkipped: false,
      }]
    },
    options: chartDefaults()
  });
}

function renderCategoriaBarChart() {
  const ctx = document.getElementById('categoriaBarChart');
  if (!ctx) return;

  const grouped = {};
  state.transacoes.filter(t => t.type === 'despesa').forEach(t => {
    const k = t.categoria || 'outros_d';
    grouped[k] = (grouped[k] || 0) + t.valor;
  });

  const entries = Object.entries(grouped).sort((a,b) => b[1]-a[1]).slice(0,8);
  const labels = entries.map(([id]) => getCatInfo('despesa', id).label);
  const values = entries.map(([,v]) => v);

  if (state.categoriaBarChart) state.categoriaBarChart.destroy();
  state.categoriaBarChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Gasto Total',
        data: values,
        backgroundColor: 'rgba(255,77,106,0.5)',
        borderColor: '#ff4d6a',
        borderWidth: 1,
        borderRadius: 6,
        borderSkipped: false,
      }]
    },
    options: { ...chartDefaults(), indexAxis: 'y' }
  });
}

function renderReportSummary() {
  const all = state.transacoes;
  const totalRec = all.filter(t=>t.type==='receita').reduce((s,t)=>s+t.valor,0);
  const totalDes = all.filter(t=>t.type==='despesa').reduce((s,t)=>s+t.valor,0);
  const saldo    = totalRec - totalDes;
  const economia = totalRec > 0 ? ((totalRec - totalDes) / totalRec * 100).toFixed(1) : 0;
  const mesRec   = all.filter(t=>t.type==='receita' && getMonthYear(t.data)===currentMonth()).reduce((s,t)=>s+t.valor,0);
  const mesDes   = all.filter(t=>t.type==='despesa' && getMonthYear(t.data)===currentMonth()).reduce((s,t)=>s+t.valor,0);

  document.getElementById('reportSummary').innerHTML = `
    <div class="report-row"><span class="report-row-label">Total de Receitas</span><span class="report-row-val" style="color:var(--green)">${fmtBRL(totalRec)}</span></div>
    <div class="report-row"><span class="report-row-label">Total de Despesas</span><span class="report-row-val" style="color:var(--red)">${fmtBRL(totalDes)}</span></div>
    <div class="report-row"><span class="report-row-label">Saldo Acumulado</span><span class="report-row-val" style="color:${saldo>=0?'var(--green)':'var(--red)'}">${fmtBRL(saldo)}</span></div>
    <div class="report-row"><span class="report-row-label">Taxa de Economia Geral</span><span class="report-row-val">${economia}%</span></div>
    <div class="report-row"><span class="report-row-label">Receitas este mês</span><span class="report-row-val" style="color:var(--green)">${fmtBRL(mesRec)}</span></div>
    <div class="report-row"><span class="report-row-label">Despesas este mês</span><span class="report-row-val" style="color:var(--red)">${fmtBRL(mesDes)}</span></div>
    <div class="report-row"><span class="report-row-label">Total de Transações</span><span class="report-row-val">${all.length}</span></div>
  `;
}

function renderTopGastos() {
  const des = [...state.transacoes]
    .filter(t => t.type === 'despesa')
    .sort((a,b) => b.valor - a.valor)
    .slice(0, 5);

  const container = document.getElementById('topGastos');
  if (!des.length) {
    container.innerHTML = `<p style="font-size:.8rem;color:var(--text-tertiary);padding:20px;text-align:center">Sem dados</p>`;
    return;
  }
  container.innerHTML = des.map((t, i) => {
    const cat = getCatInfo('despesa', t.categoria);
    return `
      <div class="top-gasto-item">
        <div class="top-gasto-rank">${i+1}</div>
        <div class="top-gasto-desc">
          <div style="font-size:.875rem;font-weight:500">${escHtml(t.descricao)}</div>
          <div style="font-size:.72rem;color:var(--text-tertiary)">${cat.label} · ${fmtDate(t.data)}</div>
        </div>
        <span class="top-gasto-val">-${fmtBRL(t.valor)}</span>
      </div>`;
  }).join('');
}

/* ============================================
   CHART DEFAULTS
   ============================================ */
function chartDefaults() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#16161f',
        borderColor: 'rgba(255,255,255,0.12)',
        borderWidth: 1,
        titleColor: '#f0f0f8',
        bodyColor: '#8888aa',
        padding: 12,
        callbacks: {
          label: (ctx) => ` ${ctx.dataset.label}: ${fmtBRL(ctx.raw)}`
        }
      }
    },
    scales: {
      x: {
        grid: { color: 'rgba(255,255,255,0.04)', drawBorder: false },
        ticks: { color: '#55556a', font: { family: "'DM Sans'", size: 11 } },
        border: { display: false }
      },
      y: {
        grid: { color: 'rgba(255,255,255,0.04)', drawBorder: false },
        ticks: {
          color: '#55556a',
          font: { family: "'DM Mono'", size: 10 },
          callback: (v) => fmtBRL(v)
        },
        border: { display: false }
      }
    }
  };
}

function getLast6Months() {
  const result = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getMonth()}-${d.getFullYear()}`;
    const label = d.toLocaleDateString('pt-BR', { month: 'short' });
    result.push({ key, label: label.charAt(0).toUpperCase() + label.slice(1) });
  }
  return result;
}

/* ============================================
   MODAL — TRANSAÇÃO
   ============================================ */
function openModal(type = 'receita', tx = null) {
  state.activeType = type;
  state.editId = tx ? tx.id : null;

  document.getElementById('modalTitle').textContent = tx ? 'Editar Transação' : 'Nova Transação';
  document.getElementById('editId').value = tx ? tx.id : '';

  // Tabs
  document.querySelectorAll('.type-tab').forEach(t => t.classList.remove('active'));
  document.querySelector(`.type-tab[data-type="${type}"]`)?.classList.add('active');

  // Populate categories
  populateCatSelect(type);

  // Fill form
  document.getElementById('inputDescricao').value = tx ? tx.descricao : '';
  document.getElementById('inputValor').value     = tx ? tx.valor.toFixed(2).replace('.', ',') : '';
  document.getElementById('inputData').value      = tx ? tx.data : todayStr();
  document.getElementById('inputCategoria').value = tx ? (tx.categoria || '') : '';
  document.getElementById('inputNota').value       = tx ? (tx.nota || '') : '';

  // Clear errors
  document.querySelectorAll('.form-group').forEach(g => g.classList.remove('has-error'));

  document.getElementById('modalBackdrop').hidden = false;
  setTimeout(() => document.getElementById('inputDescricao').focus(), 100);
}

function closeModal() {
  document.getElementById('modalBackdrop').hidden = true;
}

function populateCatSelect(type) {
  const sel = document.getElementById('inputCategoria');
  sel.innerHTML = `<option value="">Selecione…</option>` +
    (CATS[type] || []).map(c => `<option value="${c.id}">${c.emoji} ${c.label}</option>`).join('');
}

/* ── Modal Meta ── */
function openMetaModal(meta = null) {
  state.editMetaId = meta ? meta.id : null;
  document.getElementById('modalMetaTitle').textContent = meta ? 'Editar Meta' : 'Nova Meta';
  document.getElementById('editMetaId').value = meta ? meta.id : '';
  document.getElementById('inputMetaNome').value    = meta ? meta.nome : '';
  document.getElementById('inputMetaValor').value   = meta ? meta.alvo.toFixed(2).replace('.',',') : '';
  document.getElementById('inputMetaAtual').value   = meta ? (meta.atual||0).toFixed(2).replace('.',',') : '';
  document.getElementById('inputMetaEmoji').value   = meta ? (meta.emoji || '') : '';
  document.getElementById('inputMetaDeadline').value= meta ? (meta.deadline||'') : '';
  document.getElementById('modalMetaBackdrop').hidden = false;
  setTimeout(() => document.getElementById('inputMetaNome').focus(), 100);
}

function closeMetaModal() {
  document.getElementById('modalMetaBackdrop').hidden = true;
}

/* ============================================
   SAVE TRANSACTION
   ============================================ */
function saveTransaction(e) {
  e.preventDefault();

  const descEl = document.getElementById('inputDescricao');
  const valEl  = document.getElementById('inputValor');
  const dataEl = document.getElementById('inputData');
  let valid = true;

  const clearErr = (el) => el.closest('.form-group').classList.remove('has-error');
  const setErr   = (el) => { el.closest('.form-group').classList.add('has-error'); valid = false; };

  clearErr(descEl); clearErr(valEl);
  if (!descEl.value.trim()) setErr(descEl);
  const valor = parseBRL(valEl.value);
  if (!valor || valor <= 0) setErr(valEl);

  if (!valid) return;

  const tx = {
    id:        state.editId || uid(),
    type:      state.activeType,
    descricao: descEl.value.trim(),
    valor,
    data:      dataEl.value || todayStr(),
    categoria: document.getElementById('inputCategoria').value,
    nota:      document.getElementById('inputNota').value.trim(),
    createdAt: new Date().toISOString(),
  };

  if (state.editId) {
    const idx = state.transacoes.findIndex(t => t.id === state.editId);
    if (idx > -1) state.transacoes[idx] = tx;
    toast('Transação atualizada! ✓', 'success');
  } else {
    state.transacoes.unshift(tx);
    toast(`${tx.type === 'receita' ? 'Receita' : 'Despesa'} adicionada! ✓`, 'success');
  }

  DB.set('transacoes', state.transacoes);
  closeModal();
  renderPage(state.currentPage);
  if (state.currentPage !== 'dashboard') renderDashboard();
}

function saveMeta(e) {
  e.preventDefault();
  const nome  = document.getElementById('inputMetaNome').value.trim();
  const alvo  = parseBRL(document.getElementById('inputMetaValor').value);
  if (!nome || !alvo) { toast('Preencha nome e valor alvo', 'error'); return; }

  const meta = {
    id:       state.editMetaId || uid(),
    nome,
    alvo,
    atual:    parseBRL(document.getElementById('inputMetaAtual').value) || 0,
    emoji:    document.getElementById('inputMetaEmoji').value || '🎯',
    deadline: document.getElementById('inputMetaDeadline').value,
    createdAt: new Date().toISOString(),
  };

  if (state.editMetaId) {
    const idx = state.metas.findIndex(m => m.id === state.editMetaId);
    if (idx > -1) state.metas[idx] = meta;
    toast('Meta atualizada! ✓', 'success');
  } else {
    state.metas.unshift(meta);
    toast('Meta criada! 🎯', 'success');
  }

  DB.set('metas', state.metas);
  closeMetaModal();
  renderMetas();
}

/* ── DELETE ── */
function deleteTransaction(id) {
  state.transacoes = state.transacoes.filter(t => t.id !== id);
  DB.set('transacoes', state.transacoes);
  renderPage(state.currentPage);
  if (state.currentPage !== 'dashboard') renderDashboard();
  toast('Transação removida', 'info');
}

/* ============================================
   EXPORT CSV
   ============================================ */
function exportCSV() {
  const cols = ['Tipo','Descrição','Valor','Data','Categoria','Nota'];
  const rows = state.transacoes.map(t => [
    t.type === 'receita' ? 'Receita' : 'Despesa',
    `"${t.descricao.replace(/"/g,'""')}"`,
    t.valor.toFixed(2).replace('.',','),
    fmtDate(t.data),
    getCatInfo(t.type, t.categoria).label,
    `"${(t.nota||'').replace(/"/g,'""')}"`
  ]);

  const csv = [cols.join(';'), ...rows.map(r => r.join(';'))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `controlcash_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  toast('CSV exportado com sucesso!', 'success');
}

/* ============================================
   TOAST
   ============================================ */
function toast(msg, type = 'info', duration = 3000) {
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warn: '⚠️' };
  const container = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span class="toast-icon">${icons[type]||'💬'}</span><span>${msg}</span>`;
  container.appendChild(el);

  setTimeout(() => {
    el.classList.add('removing');
    el.addEventListener('animationend', () => el.remove());
  }, duration);
}

/* ============================================
   HELPERS
   ============================================ */
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function escHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function updateBadge() {
  const badge = document.getElementById('badge-transacoes');
  if (!badge) return;
  const count = state.transacoes.length;
  badge.textContent = count;
  badge.classList.toggle('visible', count > 0);
}
function closeSidebar() {
  const sidebar  = document.getElementById('sidebar');
  const overlay  = document.getElementById('sidebarOverlay');
  const toggle   = document.getElementById('menuToggle');
  sidebar.classList.remove('open');
  overlay.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
}
function openSidebar() {
  const sidebar  = document.getElementById('sidebar');
  const overlay  = document.getElementById('sidebarOverlay');
  const toggle   = document.getElementById('menuToggle');
  sidebar.classList.add('open');
  overlay.classList.add('open');
  toggle.setAttribute('aria-expanded', 'true');
}

/* ============================================
   SEED DATA (demo)
   ============================================ */
function seedData() {
  if (state.transacoes.length > 0) return;
  const hoje = new Date();
  const d = (offset) => {
    const dt = new Date(hoje);
    dt.setDate(dt.getDate() - offset);
    return dt.toISOString().slice(0,10);
  };
  const demo = [
    { type:'receita', descricao:'Salário',           valor:5500,  data:d(2),  categoria:'salario' },
    { type:'receita', descricao:'Freelance - Site',  valor:1200,  data:d(5),  categoria:'freelance' },
    { type:'despesa', descricao:'Aluguel',            valor:1400,  data:d(1),  categoria:'moradia' },
    { type:'despesa', descricao:'iFood',              valor:89.90, data:d(3),  categoria:'alimentacao' },
    { type:'despesa', descricao:'Uber',               valor:42.50, data:d(4),  categoria:'transporte' },
    { type:'despesa', descricao:'Netflix',            valor:44.90, data:d(2),  categoria:'assinaturas' },
    { type:'despesa', descricao:'Mercado',            valor:320,   data:d(6),  categoria:'alimentacao' },
    { type:'receita', descricao:'Dividendos',         valor:180,   data:d(10), categoria:'investimento' },
    { type:'despesa', descricao:'Academia',           valor:89,    data:d(8),  categoria:'saude' },
    { type:'despesa', descricao:'Curso de React',     valor:197,   data:d(12), categoria:'educacao' },
    { type:'despesa', descricao:'Roupas',             valor:230,   data:d(20), categoria:'vestuario' },
    { type:'receita', descricao:'Bônus Trimestral',   valor:2000,  data:d(25), categoria:'bonus' },
    { type:'despesa', descricao:'Luz e Água',         valor:185,   data:d(15), categoria:'moradia' },
    { type:'despesa', descricao:'Spotify',            valor:21.90, data:d(7),  categoria:'assinaturas' },
    { type:'despesa', descricao:'Bar com amigos',     valor:95,    data:d(9),  categoria:'lazer' },
  ];
  state.transacoes = demo.map(t => ({ ...t, id: uid(), nota:'', createdAt: new Date().toISOString() }));
  DB.set('transacoes', state.transacoes);

  const metasDemo = [
    { nome:'Reserva de Emergência', alvo:15000, atual:4500,  emoji:'🏦', deadline: new Date(hoje.getFullYear(), hoje.getMonth()+8, 1).toISOString().slice(0,10) },
    { nome:'Viagem para Europa',    alvo:12000, atual:2000,  emoji:'✈️', deadline: new Date(hoje.getFullYear()+1, hoje.getMonth(), 1).toISOString().slice(0,10) },
    { nome:'Notebook Novo',         alvo:5000,  atual:4900,  emoji:'💻', deadline: new Date(hoje.getFullYear(), hoje.getMonth()+1, 15).toISOString().slice(0,10) },
  ];
  state.metas = metasDemo.map(m => ({ ...m, id: uid(), createdAt: new Date().toISOString() }));
  DB.set('metas', state.metas);
}

/* ============================================
   INIT
   ============================================ */
function init() {
  // Set Chart.js defaults
  if (window.Chart) {
    Chart.defaults.font.family = "'DM Sans', sans-serif";
    Chart.defaults.color = '#55556a';
  }

  seedData();

  // Nav links
  document.querySelectorAll('[data-page]').forEach(el => {
    el.addEventListener('click', () => navigateTo(el.dataset.page));
  });

  // Mobile toggle
  document.getElementById('menuToggle').addEventListener('click', () => {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.contains('open') ? closeSidebar() : openSidebar();
  });
  document.getElementById('sidebarOverlay').addEventListener('click', closeSidebar);

  // Modals
  document.getElementById('btnNovaTransacao').addEventListener('click', () => openModal(state.currentPage === 'despesas' ? 'despesa' : 'receita'));
  document.getElementById('btnAddTransacao')?.addEventListener('click',  () => openModal('receita'));
  document.getElementById('btnAddReceita')?.addEventListener('click',    () => openModal('receita'));
  document.getElementById('btnAddDespesa')?.addEventListener('click',    () => openModal('despesa'));
  document.getElementById('btnAddMeta')?.addEventListener('click',       () => openMetaModal());
  document.getElementById('modalClose').addEventListener('click',        closeModal);
  document.getElementById('btnCancelar').addEventListener('click',       closeModal);
  document.getElementById('modalMetaClose').addEventListener('click',    closeMetaModal);
  document.getElementById('btnCancelarMeta').addEventListener('click',   closeMetaModal);

  document.getElementById('modalBackdrop').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal();
  });
  document.getElementById('modalMetaBackdrop').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeMetaModal();
  });

  // Keyboard: Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeModal(); closeMetaModal(); }
  });

  // Type tabs
  document.querySelectorAll('.type-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.type-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      state.activeType = tab.dataset.type;
      populateCatSelect(state.activeType);
    });
  });

  // Forms
  document.getElementById('transacaoForm').addEventListener('submit', saveTransaction);
  document.getElementById('metaForm').addEventListener('submit', saveMeta);

  // Valor mask
  document.getElementById('inputValor').addEventListener('input', (e) => {
    let v = e.target.value.replace(/[^\d,]/g, '');
    e.target.value = v;
  });
  document.getElementById('inputMetaValor').addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/[^\d,]/g, '');
  });
  document.getElementById('inputMetaAtual').addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/[^\d,]/g, '');
  });

  // Search
  document.getElementById('searchTransacoes').addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderTransacoes();
  });

  // Filter chips
  document.querySelectorAll('.chip[data-filter]').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.chip[data-filter]').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      state.filterType = chip.dataset.filter;
      renderTransacoes();
    });
  });

  // Export
  document.getElementById('btnExport').addEventListener('click', exportCSV);

  // Period selector
  document.querySelectorAll('.period-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  // Initial render
  navigateTo('dashboard');
  toast('Bem-vindo ao ControlCash! 🚀', 'success');
}

// Boot
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}