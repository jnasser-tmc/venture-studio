// =============================================================
// meeting.js — Pre-Read mode: In Review companies, navigation, voting
// =============================================================

// ── Filter to In Review only ─────────────────────────────────
function getMtgApps() {
  return state.allApps
    .filter(a => a.status === 'In Review')
    .sort((a, b) => getTotal(b) - getTotal(a));
}

// ── Sidebar ───────────────────────────────────────────────────
function buildMtgSidebar() {
  const nav = document.getElementById('mtg-sidebar');
  nav.querySelectorAll('.mtg-co-item').forEach(e => e.remove());
  state.meeting.apps = getMtgApps();
  state.meeting.apps.forEach((c, i) => {
    const vote = state.votes[c.submission_id];
    const voteInd = vote === 'initial_call'
      ? '<span class="mtg-sb-vote mtg-sv-yes">✓</span>'
      : vote === 'pass'
      ? '<span class="mtg-sb-vote mtg-sv-no">✕</span>'
      : '<span class="mtg-sb-vote mtg-sv-none">○</span>';
    const el = document.createElement('div');
    el.className = 'mtg-sb-item mtg-co-item';
    el.id = 'mtg-sb-' + i;
    el.onclick = () => mtgGoTo(i);
    el.innerHTML = `<span class="mtg-sb-score">${getTotal(c)}</span><div style="flex:1;min-width:0"><div class="mtg-sb-name">${esc(c.company_name || c.founder_name || 'Unnamed')}</div><div class="mtg-sb-ind">${esc(c.indication || '—')}</div></div>${voteInd}`;
    nav.appendChild(el);
  });
}

// ── Navigation ────────────────────────────────────────────────
function mtgGoTo(idx) {
  state.meeting.idx = idx;
  state.meeting.tab = 0;
  document.querySelectorAll('.mtg-sb-item').forEach(e => e.classList.remove('active'));
  const el = document.getElementById(idx === -1 ? 'mtg-sb--1' : 'mtg-sb-' + idx);
  if (el) el.classList.add('active');
  updateMtgHeader();
  updateMtgDots();
  updateMtgFooter();
  renderMtgContent();
}

function setMtgTab(t) {
  state.meeting.tab = t;
  updateMtgHeader();
  renderMtgContent();
  updateMtgFooter();
}

function mtgNavNext() {
  if (state.meeting.idx === -1) { mtgGoTo(0); return; }
  // Navigate within tabs first
  if (state.meeting.tab < 3) { setMtgTab(state.meeting.tab + 1); return; }
  // Advance to next company — require vote
  const app = state.meeting.apps[state.meeting.idx];
  if (app && !state.votes[app.submission_id]) {
    showToast('Please vote Pass or Initial Call before continuing', true);
    // Flash the vote buttons
    document.getElementById('mtg-vote-area')?.classList.add('mtg-vote-flash');
    setTimeout(() => document.getElementById('mtg-vote-area')?.classList.remove('mtg-vote-flash'), 600);
    return;
  }
  if (state.meeting.idx < state.meeting.apps.length - 1) mtgGoTo(state.meeting.idx + 1);
}

function mtgNavPrev() {
  if (state.meeting.idx === -1) return;
  if (state.meeting.tab > 0) { setMtgTab(state.meeting.tab - 1); return; }
  if (state.meeting.idx > 0) {
    const ni = state.meeting.idx - 1;
    mtgGoTo(ni);
    state.meeting.tab = 3;
    updateMtgHeader();
    renderMtgContent();
    updateMtgFooter();
  } else {
    mtgGoTo(-1);
  }
}

// ── Header ────────────────────────────────────────────────────
function updateMtgHeader() {
  const hdr = document.getElementById('mtg-co-header');
  const strip = document.getElementById('mtg-decision-strip');
  if (state.meeting.idx === -1) {
    hdr.style.display = 'none';
    if (strip) strip.style.display = 'none';
    return;
  }
  hdr.style.display = 'block';
  if (strip) strip.style.display = 'none'; // voting is in footer, not strip

  const app = state.meeting.apps[state.meeting.idx];
  if (!app) return;

  const dateStr = app.created_at
    ? new Date(app.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : '';

  document.getElementById('mtg-co-name').textContent    = app.company_name || 'Unnamed Company';
  document.getElementById('mtg-co-product').textContent = app.indication || '—';
  document.getElementById('mtg-co-badges').innerHTML = [
    app.founder_name     ? `<div class="meta-pill">👤 ${esc(app.founder_name)}</div>` : '',
    app.raised_to_date   ? `<div class="meta-pill"><strong>Raised:</strong> ${esc(app.raised_to_date)}</div>` : '',
    app.next_raise       ? `<div class="meta-pill"><strong>Next:</strong> ${esc(app.next_raise)}</div>` : '',
    app.development_stage? `<div class="meta-pill">${esc(app.development_stage)}</div>` : '',
    app.headquarters     ? `<div class="meta-pill">📍 ${esc(app.headquarters)}</div>` : '',
    dateStr              ? `<div class="meta-pill">${dateStr}</div>` : '',
    app.deck_file_url    ? `<a class="meta-pill" href="${esc(app.deck_file_url)}" target="_blank" style="color:var(--cyan);text-decoration:none">📄 Pitch Deck ↗</a>` : '',
  ].join('');

  document.getElementById('mtg-score-num').textContent = getTotal(app);
  const confEl = document.getElementById('mtg-conf-badge');
  confEl.textContent = (app.overall_confidence || '') + ' Confidence';
  const cl = confClass(app.overall_confidence);
  confEl.className = 'mtg-conf-badge ' + (cl === 'conf-high' ? 'mtg-conf-high' : cl === 'conf-medium' ? 'mtg-conf-med' : cl === 'conf-low' ? 'mtg-conf-low' : '');

  [0, 1, 2, 3].forEach(i => {
    const btn = document.getElementById('mtg-tab-' + i);
    if (!btn) return;
    btn.classList.toggle('active', i === state.meeting.tab);
    btn.querySelector('.mtg-tab-num').style.background = i === state.meeting.tab ? 'var(--indigo)' : 'var(--border)';
    btn.querySelector('.mtg-tab-num').style.color = i === state.meeting.tab ? '#fff' : 'var(--text-muted)';
  });
}

// ── Dots ──────────────────────────────────────────────────────
function updateMtgDots() {
  document.getElementById('mtg-dots').innerHTML =
    `<button class="mtg-fn-dot${state.meeting.idx === -1 ? ' active' : ''}" onclick="mtgGoTo(-1)" title="Overview"></button>` +
    state.meeting.apps.map((_, i) =>
      `<button class="mtg-fn-dot${state.meeting.idx === i ? ' active' : ''}" onclick="mtgGoTo(${i})"></button>`
    ).join('');
}

// ── Footer ────────────────────────────────────────────────────
function updateMtgFooter() {
  document.getElementById('mtg-prev').disabled = (state.meeting.idx === -1);

  const app     = state.meeting.idx >= 0 ? state.meeting.apps[state.meeting.idx] : null;
  const vote    = app ? (state.votes[app.submission_id] || null) : null;
  const isLast  = state.meeting.idx === state.meeting.apps.length - 1;

  // Vote buttons
  const voteEl = document.getElementById('mtg-vote-area');
  if (app) {
    voteEl.innerHTML = `
      <button class="mtg-vote-btn${vote === 'pass' ? ' active-pass' : ''}" onclick="submitVote('pass')">✕ Pass</button>
      <button class="mtg-vote-btn${vote === 'initial_call' ? ' active-ic' : ''}" onclick="submitVote('initial_call')">✓ Initial Call</button>`;
    voteEl.style.display = 'flex';
  } else {
    voteEl.innerHTML = '';
    voteEl.style.display = 'none';
  }

  // Position + tab dots
  document.getElementById('mtg-pos').textContent = state.meeting.idx >= 0
    ? `${state.meeting.idx + 1}/${state.meeting.apps.length}` : 'Overview';
  const tdEl = document.getElementById('mtg-tab-dots');
  tdEl.innerHTML = state.meeting.idx >= 0
    ? [0, 1, 2, 3].map(i =>
        `<button class="mtg-fn-tab-dot${state.meeting.tab === i ? ' active' : ''}" onclick="setMtgTab(${i})"></button>`
      ).join('')
    : '';

  // Next button label
  const nextBtn = document.getElementById('mtg-next');
  const needsVote = app && !vote && state.meeting.tab === 3;
  if (state.meeting.idx === -1) {
    nextBtn.textContent = 'Begin →';
    nextBtn.disabled = false;
  } else if (state.meeting.tab < 3) {
    nextBtn.textContent = 'Next Tab →';
    nextBtn.disabled = false;
  } else if (isLast) {
    nextBtn.textContent = 'Done';
    nextBtn.disabled = true;
  } else {
    nextBtn.textContent = needsVote ? 'Vote to Continue →' : 'Next Company →';
    nextBtn.disabled = false;
  }
}

// ── Voting ────────────────────────────────────────────────────
async function submitVote(vote) {
  const app = state.meeting.apps[state.meeting.idx];
  if (!app) return;
  const sid     = app.submission_id;
  const current = state.votes[sid];
  const newVote = current === vote ? null : vote; // toggle off if same

  state.votes[sid] = newVote;
  updateMtgFooter();

  // Refresh sidebar vote indicators
  buildMtgSidebar();
  document.querySelectorAll('.mtg-sb-item').forEach(e => e.classList.remove('active'));
  const el = document.getElementById('mtg-sb-' + state.meeting.idx);
  if (el) el.classList.add('active');

  if (newVote) {
    await saveVote(sid, newVote);
    showToast(newVote === 'initial_call' ? '✓ Initial Call recorded' : '✕ Pass recorded');
  } else {
    await clearVote(sid);
    showToast('Vote cleared');
  }
}

// ── Content rendering (uses review.js builders) ───────────────
async function renderMtgContent() {
  const el = document.getElementById('mtg-tab-content');
  el.scrollTop = 0;

  if (state.meeting.idx === -1) { renderMtgCover(el); return; }

  const app = state.meeting.apps[state.meeting.idx];
  if (!app) return;

  if (state.meeting.tab === 0) {
    el.innerHTML = buildSummaryTab(app);
    initRadarChart(app);
    bindRubricInputs(app);
  } else if (state.meeting.tab === 1) {
    el.innerHTML = buildApplicationTab(app);
  } else if (state.meeting.tab === 2) {
    el.innerHTML = buildAIReviewTab(app);
  } else {
    const sid = app.submission_id;
    if (state.meeting.landscapeCache[sid]) {
      el.innerHTML = buildLandscapeTab(state.meeting.landscapeCache[sid], app);
      return;
    }
    el.innerHTML = '<div class="landscape-loading"><div class="loading-spinner lg"></div><span style="font-size:14px">Loading competitive landscape…</span></div>';
    const rows = await fetchLandscapeData(sid);
    state.meeting.landscapeCache[sid] = rows;
    el.innerHTML = buildLandscapeTab(rows, app);
  }
}

// ── Cover / overview ──────────────────────────────────────────
function renderMtgCover(el) {
  const apps = state.meeting.apps;
  if (!apps.length) {
    el.innerHTML = `<div id="mtg-cover" style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;padding:40px;gap:16px;text-align:center">
      <div class="mtg-cover-title">Pre-Read Review</div>
      <div style="font-size:16px;color:rgba(255,255,255,0.6)">No companies currently marked "In Review"</div>
      <div style="font-size:14px;color:rgba(255,255,255,0.4);max-width:360px">Set a company's status to "In Review" in the Applications tab to include it here.</div>
    </div>`;
    return;
  }

  const rows = apps.map((app, i) => {
    const pct  = Math.round((getTotal(app) / 24) * 100);
    const cl   = confClass(app.overall_confidence);
    const cc   = cl === 'conf-high' ? 'var(--may-green)' : cl === 'conf-medium' ? '#d4a000' : cl === 'conf-low' ? 'var(--red)' : 'var(--text-dim)';
    const vote = state.votes[app.submission_id];
    const voteBadge = vote === 'initial_call'
      ? `<span style="font-size:12px;font-weight:700;color:var(--may-green)">✓ Initial Call</span>`
      : vote === 'pass'
      ? `<span style="font-size:12px;font-weight:700;color:var(--red)">✕ Pass</span>`
      : `<span style="font-size:12px;color:rgba(255,255,255,0.35)">Not voted</span>`;
    return `<div class="mtg-cover-card" onclick="mtgGoTo(${i})">
      <div class="mtg-cc-name">${esc(app.company_name || app.founder_name || 'Unnamed')}</div>
      <div class="mtg-cc-ind">${esc(app.indication || '—')}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-top:8px">
        <div><span class="mtg-cc-score">${getTotal(app)}</span><span class="mtg-cc-max"> /24</span></div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:3px">
          <span style="font-size:12px;font-weight:600;color:${cc}">${app.overall_confidence || ''}</span>
          ${voteBadge}
        </div>
      </div>
      <div class="mtg-cc-bar"><div class="mtg-cc-bar-fill" style="width:${pct}%"></div></div>
    </div>`;
  }).join('');

  el.innerHTML = `<div id="mtg-cover" style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;padding:40px;gap:28px">
    <div class="mtg-cover-title">Pre-Read Review<br><span style="font-size:16px;font-weight:400;opacity:0.6">Companies In Review — ${apps.length} total</span></div>
    <div class="mtg-cover-sub">Select a company to begin, or press Begin →</div>
    <div class="mtg-cover-grid">${rows}</div>
  </div>`;
}

// ── Entry point ───────────────────────────────────────────────
async function switchToMeeting() {
  switchView('meeting');
  if (!state.allWorkflows.length) {
    const wfs = await fetchAllWorkflows();
    state.allWorkflows = wfs;
    wfs.forEach(wf => {
      state.workflowCache[wf.submission_id] = wf;
      const a = state.allApps.find(x => x.submission_id === wf.submission_id);
      if (a && wf.status) a.status = wf.status;
    });
  }
  await loadVotes();
  state.meeting.apps = getMtgApps();
  buildMtgSidebar();
  mtgGoTo(-1);
}

// ── Keyboard nav ──────────────────────────────────────────────
document.addEventListener('keydown', e => {
  if (state.currentView !== 'meeting') return;
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); mtgNavNext(); }
  if (e.key === 'ArrowLeft'  || e.key === 'ArrowUp')   { e.preventDefault(); mtgNavPrev(); }
  if (e.key === '1') setMtgTab(0);
  if (e.key === '2') setMtgTab(1);
  if (e.key === '3') setMtgTab(2);
  if (e.key === '4') setMtgTab(3);
});