// =============================================================
// review.js — Queue, application detail, all tab builders
// =============================================================


function setFilter(f, el) {
  if (f==='__diligence__') {
    state.activeFilter='__diligence__';
    document.querySelectorAll('.filter-pill:not(.type-pill)').forEach(p=>p.classList.remove('active'));
    if (el) el.classList.add('active'); renderQueue(); return;
  }
  state.activeFilter=f; document.querySelectorAll('.filter-pill:not(.type-pill)').forEach(p=>p.classList.remove('active'));
  el.classList.add('active'); renderQueue();
}

function setTypeFilter(f, el) {
  if (state.activeTypeFilter===f) { state.activeTypeFilter='all'; document.querySelectorAll('.type-pill').forEach(p=>p.classList.remove('active')); }
  else { state.activeTypeFilter=f; document.querySelectorAll('.type-pill').forEach(p=>p.classList.remove('active')); if(el) el.classList.add('active'); }
  renderQueue();
}


function renderQueue() {
  const search=document.getElementById('searchInput').value.toLowerCase();
  const sort=document.getElementById('sortSelect').value;
  let apps=state.allApps.filter(a=>{
    const mf=state.activeFilter==='all'||(state.activeFilter==='__diligence__'?(!!a.diligence_stage||a.status==='Initial Call'):a.status===state.activeFilter);
    const mt=state.activeTypeFilter==='all'||a.application_type===state.activeTypeFilter;
    const ms=!search||(a.company_name||'').toLowerCase().includes(search)||(a.indication||'').toLowerCase().includes(search);
    return mf&&mt&&ms;
  });
  apps=[...apps].sort((a,b)=>{
    if(sort==='score-desc') return getTotal(b)-getTotal(a);
    if(sort==='score-asc')  return getTotal(a)-getTotal(b);
    if(sort==='date-desc')  return new Date(b.created_at||0)-new Date(a.created_at||0);
    if(sort==='date-asc')   return new Date(a.created_at||0)-new Date(b.created_at||0);
    if(sort==='name-asc')   return (a.company_name||'').localeCompare(b.company_name||'');
    return 0;
  });
  state.filteredApps=apps;
  const list=document.getElementById('queueList');
  if (!apps.length){list.innerHTML='<div class="queue-empty"><p>No applications match</p></div>';return;}
  list.innerHTML=apps.map(app=>{
    const total=getTotal(app), pct=Math.round((total/24)*100);
    const sCls=statusClass(app.status);
    const isActive=app.submission_id===state.activeId?'active':'';
    const dateStr=app.created_at?new Date(app.created_at).toLocaleDateString('en-US',{month:'short',day:'numeric'}):'';
    return `<div class="queue-card ${isActive}" onclick="selectApp('${app.submission_id}')">
      <div class="card-top"><div class="card-company">${esc(app.company_name||app.founder_name||'Unnamed')}</div><div class="score-badge">${total}<span class="max">/24</span></div><div class="agenda-toggle ${state.agendaSet.has(app.submission_id)?'on':''}" title="${state.agendaSet.has(app.submission_id)?'Remove from agenda':'Add to agenda'}" onclick="event.stopPropagation();toggleAgenda('${app.submission_id}')"></div></div>
      <div class="card-indication">${esc(app.indication||'—')}</div>
      <div class="card-meta">
        <span class="status-tag ${sCls}">${esc(app.status||'New')}</span>
        ${app.diligence_stage?`<span class="diligence-badge ${app.diligence_stage==='Active Diligence'?'active-diligence':app.diligence_stage==='Deep Diligence'?'deep-diligence':''}">${esc(app.diligence_stage)}</span>`:''}
        ${dateStr?`<span style="font-size:14px;color:var(--text-dim);margin-left:auto">${dateStr}</span>`:''}
      </div>
      <div class="score-bar-wrap"><div class="score-bar-fill" style="width:${pct}%"></div></div>
    </div>`;
  }).join('');
}


async function selectApp(submissionId, preserveTab) {
  state.activeId=submissionId; if (!preserveTab) state.activeTab='summary';
  renderQueue();
  const app=state.allApps.find(a=>a.submission_id===submissionId); if (!app) return;
  document.getElementById('placeholderScreen').style.display='none';
  document.getElementById('detailWrapper').classList.add('visible');
  document.getElementById('dhCompanyName').textContent=app.company_name||'Unnamed Company';
  document.getElementById('dhIndication').textContent=app.indication||'—';
  document.getElementById('totalScoreNum').textContent=getTotal(app);
  document.getElementById('unsavedIndicator').classList.remove('visible');
  const dateStr=app.created_at?new Date(app.created_at).toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'}):'';
  document.getElementById('dhMetaPills').innerHTML=[
    app.founder_name   ?`<div class="meta-pill">👤 ${esc(app.founder_name)}</div>`:'',
    app.raised_to_date ?`<div class="meta-pill"><strong>Raised:</strong> ${esc(app.raised_to_date)}</div>`:'',
    app.next_raise     ?`<div class="meta-pill"><strong>Next:</strong> ${esc(app.next_raise)}</div>`:'',
    app.development_stage?`<div class="meta-pill">${esc(app.development_stage)}</div>`:'',
    app.headquarters   ?`<div class="meta-pill">📍 ${esc(app.headquarters)}</div>`:'',
    dateStr            ?`<div class="meta-pill">${dateStr}</div>`:'',
    app.deck_file_url  ?`<a class="meta-pill" href="${esc(app.deck_file_url)}" target="_blank" style="color:var(--cyan);text-decoration:none">📄 Pitch Deck ↗</a>`:'',
  ].join('');
  // Fetch workflow in parallel with landscape
  const [landscapeRows, workflowData] = await Promise.all([
    fetchLandscapeData(submissionId),
    fetchWorkflow(submissionId),
  ]);
  state.workflowCache[submissionId] = workflowData || {};

  document.getElementById('panelSummary').innerHTML     = buildSummaryTab(app);
  document.getElementById('panelApplication').innerHTML = buildApplicationTab(app);
  document.getElementById('panelAiReview').innerHTML    = buildAIReviewTab(app);
  document.getElementById('panelLandscape').innerHTML   = buildLandscapeTab(landscapeRows, app);
  document.getElementById('panelWorkflow').innerHTML    = buildWorkflowTab(app);
  populateDecisionStrip(submissionId);
  activateTab(state.activeTab); initRadarChart(app); bindRubricInputs(app);
}


function switchTab(tab) { state.activeTab=tab; activateTab(tab); }


function activateTab(tab) {
  document.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));
  document.querySelectorAll('.tab-panel').forEach(p=>p.classList.remove('active'));
  const m={'summary':'Summary','application':'Application','ai-review':'AiReview','landscape':'Landscape','workflow':'Workflow'};
  if (m[tab]) { document.getElementById('tabBtn'+m[tab])?.classList.add('active'); document.getElementById('panel'+m[tab])?.classList.add('active'); }
}


function buildLandscapeTab(rows, app) {
  if (!rows || !rows.length) {
    state.landscapeCompetitors = [];
    return `<div class="landscape-empty"><div class="landscape-empty-hex"></div><div style="font-weight:600;color:var(--text-muted)">No landscape data yet</div><div style="font-size:14px;color:var(--text-dim)">Run a screening to populate the competitive landscape for this submission.</div></div>`;
  }

  const soc = rows.find(r => r.entry_type === 'standard_of_care');
  const directs = rows.filter(r => r.entry_type === 'direct');
  const indirects = rows.filter(r => r.entry_type === 'indirect');
  const assessment = rows.find(r => r.entry_type === 'competitive_assessment');

  state.landscapeCompetitors = [...directs, ...indirects];

  const parts = [];

  if (assessment?.assessment_text) {
    parts.push(`
      <div class="summary-hero" style="margin-bottom:16px;">
        <div class="card-label">Competitive Assessment</div>
        <div class="narrative-body">${esc(assessment.assessment_text)}</div>
      </div>
    `);
  }

if (soc) {
  const dt = soc.soc_displacement_type || '';
  const dl = dt === 'complement'
    ? '+ Complements SOC'
    : dt === 'displace'
      ? '✕ Must Displace SOC'
      : '';
  const dc = dt === 'displace' ? 'displace-displace' : 'displace-complement';

  parts.push(`
    <div class="soc-card">
      <div class="soc-header">
        <div class="soc-title">Standard of Care</div>
        <div class="soc-badges">
          ${dl ? `<span class="displacement-badge ${dc}">${esc(dl)}</span>` : ''}
        </div>
      </div>

      ${soc.mechanism_approach ? `<div class="soc-mechanism">Current methods: ${esc(soc.mechanism_approach)}</div>` : ''}

      ${soc.soc_description ? `<div class="soc-description">${esc(soc.soc_description)}</div>` : ''}

      ${soc.notes ? `<div class="soc-notes">${esc(soc.notes)}</div>` : ''}

      ${soc.soc_reimbursement_codes ? `
        <div class="soc-cpt">
          ${esc(soc.soc_reimbursement_codes)}
        </div>
      ` : ''}
    </div>
  `);
}
  if (directs.length) {
    parts.push(`
      <div class="landscape-section-head">
        <span class="landscape-section-label">Direct Competitors</span>
        <span class="competitor-count">${directs.length}</span>
      </div>
      <div class="competitor-grid">
        ${directs.map((c, i) => buildCompetitorCard(c, 'direct', i)).join('')}
      </div>
    `);
  }

  if (indirects.length) {
    parts.push(`
      <div class="landscape-section-head">
        <span class="landscape-section-label">Indirect Competitors &amp; Adjacent Technologies</span>
        <span class="competitor-count">${indirects.length}</span>
      </div>
      <div class="competitor-grid">
        ${indirects.map((c, i) => buildCompetitorCard(c, 'indirect', directs.length + i)).join('')}
      </div>
    `);
  }

  return parts.join('');
}

function buildCompetitorCard(c, type, idx) {
  const sc = getStageClass(c.development_stage);
  const sourceText = c.mechanism_approach || c.notes || '';
  const teaser = sourceText.length > 170
    ? sourceText.slice(0, 167).replace(/\s+\S*$/, '') + '…'
    : sourceText;

  return `
    <div class="competitor-card ${type} competitor-card-collapsed"
         role="button"
         tabindex="0"
         onclick="openCompetitorModal(${idx})"
         onkeydown="if(event.key==='Enter' || event.key===' '){ event.preventDefault(); openCompetitorModal(${idx}); }">
      <div class="competitor-card-top">
        <div class="competitor-name">${esc(c.competitor_name || '—')}</div>
        <div class="competitor-tags">
          ${c.development_stage ? `<span class="stage-chip ${sc}">${esc(c.development_stage)}</span>` : ''}
        </div>
      </div>
      ${c.hq_location ? `<div class="competitor-meta"><span class="comp-meta-chip">📍 ${esc(c.hq_location)}</span></div>` : ''}
      ${teaser ? `<div class="competitor-teaser">${esc(teaser)}</div>` : ''}
      <div class="competitor-card-cta">View details →</div>
    </div>
  `;
}

function getStageClass(s) {
  if (!s) return 'stage-default'; const l=s.toLowerCase();
  if (l.includes('commercial')||l.includes('public')) return 'stage-commercial';
  if (l.includes('clinical')) return 'stage-clinical';
  if (l.includes('pre'))      return 'stage-preclinical';
  return 'stage-default';
}

function openCompetitorModal(idx) {
  if (idx === undefined || idx === null) return;
  const competitors = state.landscapeCompetitors || [];
  const c = competitors[idx];
  if (!c) return;

  const sc = getStageClass(c.development_stage);
  const type = c.entry_type === 'direct' ? 'direct' : 'indirect';
  const typeLabel = c.entry_type === 'direct' ? 'Direct Competitor' : 'Indirect / Adjacent';

  const nameHtml = c.competitor_website
    ? `<a href="${esc(c.competitor_website)}" target="_blank" rel="noopener">${esc(c.competitor_name || '—')} ↗</a>`
    : esc(c.competitor_name || '—');

  const bodyEl = document.getElementById('competitorModalBody');
  const modalEl = document.getElementById('competitorModal');
  if (!bodyEl || !modalEl) return;

  bodyEl.innerHTML = `
    <div class="cmod-header ${type}">
      <div style="flex:1;min-width:0">
        <div class="cmod-name">${nameHtml}</div>
        <div class="cmod-meta-row">
          ${c.development_stage ? `<span class="stage-chip ${sc}">${esc(c.development_stage)}</span>` : ''}
          <span class="cmod-type-badge">${typeLabel}</span>
          ${c.hq_location ? `<span class="cmod-loc">📍 ${esc(c.hq_location)}</span>` : ''}
        </div>
      </div>
      <button class="cmod-close" type="button" aria-label="Close competitor details" onclick="closeCompetitorModal()">✕</button>
    </div>

    ${c.mechanism_approach ? `
      <div class="cmod-section">
        <div class="cmod-section-label">Technology / Approach</div>
        <div class="cmod-section-body">${esc(c.mechanism_approach)}</div>
      </div>
    ` : ''}

    ${c.funding_raised ? `
      <div class="cmod-section">
        <div class="cmod-section-label">Funding / Revenue</div>
        <div class="cmod-section-body cmod-funding">💰 ${esc(c.funding_raised)}</div>
      </div>
    ` : ''}

    ${c.notes ? `
      <div class="cmod-section">
        <div class="cmod-section-label">Additional Notes</div>
        <div class="cmod-section-body cmod-notes">${esc(c.notes)}</div>
      </div>
    ` : ''}

    ${c.competitor_website ? `
      <div class="cmod-footer">
        <a href="${esc(c.competitor_website)}" target="_blank" rel="noopener" class="btn btn-secondary" style="font-size:13px;text-decoration:none">
          Visit Website ↗
        </a>
      </div>
    ` : ''}
  `;

  modalEl.classList.add('open');
}

function closeCompetitorModal() {
  const modalEl = document.getElementById('competitorModal');
  const bodyEl = document.getElementById('competitorModalBody');
  if (modalEl) {
    modalEl.classList.remove('open');
  }
  if (bodyEl) {
    bodyEl.innerHTML = '';
  }
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeCompetitorModal();
  }
});


function buildMarketSizingCard(app) {
 
  // fmtB — explicit null check, treats 0 as valid
  const fmtB = n => (n === null || n === undefined || n === '')
    ? null
    : (n >= 1e12 ? `$${(n/1e12).toFixed(1)}T`
     : n >= 1e9  ? `$${(n/1e9).toFixed(1)}B`
     : n >= 1e6  ? `$${Math.round(n/1e6)}M`
     : `$${n}`);
 
  // Deck figures (from pitchdeck_decks via screening_full)
  const tamStr = fmtB(app.tam_usd);
  const samStr = fmtB(app.sam_usd);
  const somStr = fmtB(app.som_usd);
 
  // Analyst structured fields (new — from claude_screening)
  const resMkt    = app.market_tam_usd != null ? fmtB(app.market_tam_usd) : null;
  const resGrowth = app.market_growth_rate || null;
  const resSource = app.market_source     || null;
  const resNote   = app.market_note       || null;
 
  // Explicit booleans — no truthy-value leakage
  const hasStructuredAnalyst = !!(resMkt || resGrowth || resSource || resNote);
  const hasAnalyst = !!(hasStructuredAnalyst || app.tam_value_estimate || app.market_takeaway);
  const hasDeck    = !!(tamStr || samStr || somStr || app.market_statement);
 
  if (!hasDeck && !hasAnalyst) return '';
 
  // Takeaway — prefer dedicated field, fall back to first sentence of rationale
  // String() guard ensures we never call .split on a non-string
  const rawTakeaway = String(
    app.market_takeaway ||
    (app.tam_rationale ? app.tam_rationale.split(/(?<=[.!?])\s+/)[0] : '')
  );
  const takeaway = rawTakeaway.length > 180
    ? rawTakeaway.slice(0, 177).trimEnd() + '...'
    : rawTakeaway.trim();
 
  const deckIcon = `<svg width="13" height="13" viewBox="0 0 13 13" fill="none" style="flex-shrink:0">
    <rect x="1.5" y="1" width="10" height="11" rx="1.5" stroke="var(--sapphire)" stroke-width="1.2"/>
    <line x1="3.5" y1="4.5" x2="9.5" y2="4.5" stroke="var(--sapphire)" stroke-width="1.1"/>
    <line x1="3.5" y1="7"   x2="9.5" y2="7"   stroke="var(--sapphire)" stroke-width="1.1"/>
    <line x1="3.5" y1="9.5" x2="7"   y2="9.5"  stroke="var(--sapphire)" stroke-width="1.1"/>
  </svg>`;
 
  const resIcon = `<svg width="13" height="13" viewBox="0 0 13 13" fill="none" style="flex-shrink:0">
    <circle cx="6.5" cy="6.5" r="5.5" stroke="var(--may-green)" stroke-width="1.2"/>
    <line x1="6.5" y1="3.5" x2="6.5" y2="7.2" stroke="var(--may-green)" stroke-width="1.3" stroke-linecap="round"/>
    <circle cx="6.5" cy="9.2" r="0.75" fill="var(--may-green)"/>
  </svg>`;
 
  // ── Left: deck column ─────────────────────────────────────────
  const deckCol = `
    <div class="ms-col ms-col-deck">
      <div class="ms-col-head">${deckIcon}<span class="ms-col-label ms-lbl-deck">From the deck</span></div>
      ${tamStr||samStr||somStr ? `
        <div class="ms-nums">
          ${tamStr?`<div class="ms-num-block"><div class="ms-num ms-num-tam">${tamStr}</div><div class="ms-num-lbl">TAM</div></div>`:''}
          ${samStr?`<div class="ms-num-block"><div class="ms-num ms-num-sam">${samStr}</div><div class="ms-num-lbl">SAM</div></div>`:''}
          ${somStr?`<div class="ms-num-block"><div class="ms-num ms-num-som">${somStr}</div><div class="ms-num-lbl">SOM</div></div>`:''}
        </div>` :
        `<div class="ms-empty">No market figures extracted from deck</div>`}
      ${app.market_statement ? `<div class="ms-deck-stmt">"${esc(app.market_statement)}"</div>` : ''}
    </div>`;
 
  // ── Right: analyst column ─────────────────────────────────────
  // Renders whenever ANY structured field exists.
  // Falls back to legacy narrative only when zero structured fields populated.
  const analystBody = hasStructuredAnalyst ? `
    ${resMkt ? `
      <div class="ms-res-mkt">${esc(resMkt)}</div>
      <div class="ms-res-caption">Research figure</div>
    ` : ''}
    ${resGrowth ? `
      <div style="margin:8px 0 12px"><span class="ms-res-growth">${esc(resGrowth)}</span></div>
    ` : (resMkt ? '<div style="margin-bottom:12px"></div>' : '')}
    ${resNote ? `<div class="ms-res-context">${esc(resNote)}</div>` : ''}
    ${resSource && !resMkt && !resNote
      ? `<div class="ms-res-context">External research referenced.</div>` : ''}
    ${resSource ? `<div class="ms-res-source">Source: ${esc(resSource)}</div>` : ''}
  ` : app.tam_value_estimate ? `
    <div class="ms-res-context">${esc(app.tam_value_estimate)}</div>
  ` : `<div class="ms-empty">No external research on file</div>`;
 
  const analystCol = `
    <div class="ms-col ms-col-analyst">
      <div class="ms-col-head">${resIcon}<span class="ms-col-label ms-lbl-analyst">Analyst research</span></div>
      ${analystBody}
    </div>`;
 
  return `
    <div class="ms-card">
      <div class="ms-card-hd">
        <span class="ms-card-title">Market Sizing</span>
        <span class="ms-card-sub">Deck vs external research</span>
      </div>
      <div class="ms-grid">
        ${deckCol}
        <div class="ms-vdivider"></div>
        ${analystCol}
      </div>
      ${takeaway ? `
      <div class="ms-footer">
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" style="flex-shrink:0;margin-top:3px">
          <path d="M5 1v4M5 7.5v.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
        </svg>
        <span class="ms-footer-text">${esc(takeaway)}</span>
      </div>` : ''}
    </div>`;
}

function buildSummaryTab(app, opts) {
  const readOnly = opts?.readOnly || false;
  const strengths = Array.isArray(app.key_strengths) ? app.key_strengths : [];
  const concerns  = Array.isArray(app.key_concerns)  ? app.key_concerns  : [];

  const rubricRows = RUBRIC_DIMS.map(d => {
    const score = app.scores?.[d.key] || 0;
    const pips  = [1,2,3,4].map(i=>`<div class="pip ${i<=score?'filled':''}"></div>`).join('');
    const subTags = d.subs.filter(s=>app[s.k]).map(s=>`<span class="rubric-sub-chip"><strong>${s.l}:</strong> ${esc(app[s.k])}</span>`).join('');
    return `<div class="rubric-row">
      <span class="rubric-name">${d.label}</span>
      <div class="rubric-pip-row" id="pips-${d.key}">${pips}</div>
      ${readOnly
        ? `<span class="rubric-score-display">${score}</span>`
        : `<input class="rubric-score-input" type="number" min="0" max="4" value="${score}" id="score-${d.key}" data-dim="${d.key}" />`}
      <span class="rubric-max">/4</span>
      ${subTags ? `<div class="rubric-sub-tags">${subTags}</div>` : ''}
    </div>`;
  }).join('');


  return `
  ${app.deck_summary ? `
    <div class="summary-hero">
      <div class="card-label">Summary</div>
      <div class="narrative-body">${esc(app.deck_summary)}</div>
    </div>
  ` : ''}

  <div class="summary-grid-3">
    <div class="card">
      <div class="card-label">Indication</div>
      <div class="narrative-body">
        ${esc(app.rubric_indication || app.indication || '—')}
      </div>
    </div>

    <div class="card">
      <div class="card-label">Problem</div>
      <div class="narrative-body">
        ${esc(app.problem_summary || app.deck_problem_one_line || app.problem_statement || '—')}
      </div>
    </div>

    <div class="card">
      <div class="card-label">Solution</div>
      <div class="narrative-body">
        ${esc(app.solution_summary || app.deck_solution_one_line || app.solution || '—')}
      </div>
    </div>
  </div>

  <div class="detail-grid">
    <div class="card radar-card">
      <div class="card-label">Score Radar</div>
      <canvas id="radarChart"></canvas>
    </div>

    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <div class="card-label">Rubric Scores</div>
        ${readOnly ? '' : '<button class="btn btn-primary" onclick="commitSave()">Save</button>'}
      </div>
      ${rubricRows}
    </div>
  </div>

    ${buildMarketSizingCard(app)}
    <div class="detail-grid" style="margin-bottom:0">
      <div class="card"><div class="card-label">Key Strengths</div>
        <div class="list-items">${strengths.map(s=>`<div class="list-item"><div class="list-dot dot-green"></div><span>${esc(s)}</span></div>`).join('')||'<span style="font-size:14px;color:var(--text-dim)">Not yet screened</span>'}</div>
      </div>
      <div class="card"><div class="card-label">Key Concerns</div>
        <div class="list-items">${concerns.map(c=>`<div class="list-item"><div class="list-dot dot-red"></div><span>${esc(c)}</span></div>`).join('')||'<span style="font-size:14px;color:var(--text-dim)">Not yet screened</span>'}</div>
      </div>
    </div>`;
}


function buildApplicationTab(app) {
  const toArr = v => !v ? [] : Array.isArray(v) ? v : String(v).split(',').map(s=>s.trim()).filter(Boolean);
  const stageArr = toArr(app.development_stage), indArr = toArr(app.indication), investArr = toArr(app.investment_stage);
  const dil = formatMoneyRaw(app.dilutive_funding), non = formatMoneyRaw(app.non_dilutive_funding);
  const nxt = app.next_raise ? String(app.next_raise) : null;

  const milestones = app.upcoming_milestones
    ? (Array.isArray(app.upcoming_milestones)
        ? app.upcoming_milestones
        : String(app.upcoming_milestones).split(/\n/).map(s=>s.replace(/^\s*-\s*/,'').trim()).filter(Boolean))
    : [];

  const supportArr = app._raw?.support
    ? (Array.isArray(app._raw.support) ? app._raw.support : String(app._raw.support).split(',').map(s=>s.trim()).filter(Boolean))
    : [];

  const fv = v => v ? `<div class="field-value">${esc(String(v))}</div>` : `<div class="field-value"><span class="field-empty">—</span></div>`;

  return `
    ${(app.tally_description) ? `
    <div class="card">
      <div class="card-label">Company Description</div>
      <div class="narrative-body" style="margin-top:4px">${esc(app.tally_description)}</div>
    </div>` : ''}

    <div class="detail-grid">
      <div class="card">
        <div class="card-label">Problem</div>
        <div class="narrative-body" style="margin-top:4px">${esc(app.tally_problem || '—')}</div>
      </div>
      <div class="card">
        <div class="card-label">Solution</div>
        <div class="narrative-body" style="margin-top:4px">${esc(app.tally_solution || '—')}</div>
      </div>
    </div>

    <div class="detail-grid">
      <div class="card">
        <div class="card-label">Company Details</div>
        <div class="field-grid">
          <div class="field-row"><div class="field-label">Type</div>${fv(app.application_type)}</div>
          <div class="field-row"><div class="field-label">HQ</div>${fv(app.headquarters)}</div>
          <div class="field-row"><div class="field-label">FTEs</div>${fv(app.ftes)}</div>
          <div class="field-row"><div class="field-label">Founded</div>${fv(app.founded)}</div>
          <div class="field-row"><div class="field-label">IP Status</div>${fv(app.ip_status)}</div>
          <div class="field-row"><div class="field-label">Email</div><div class="field-value">${app.email?`<a href="mailto:${esc(app.email)}" style="color:var(--cyan)">${esc(app.email)}</a>`:'<span class="field-empty">—</span>'}</div></div>
          <div class="field-row full"><div class="field-label">Dev Stage</div><div class="field-value">${stageArr.length?stageArr.map(s=>`<span class="stage-tag">${esc(s)}</span>`).join(''):'<span class="field-empty">—</span>'}</div></div>
          <div class="field-row full"><div class="field-label">Inv Stage</div><div class="field-value">${investArr.length?investArr.map(s=>`<span class="stage-tag">${esc(s)}</span>`).join(''):'<span class="field-empty">—</span>'}</div></div>
          <div class="field-row full"><div class="field-label">Indication</div><div class="field-value">${indArr.length?indArr.map(s=>`<span class="indic-tag">${esc(s)}</span>`).join(''):'<span class="field-empty">—</span>'}</div></div>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:16px">
        <div class="card">
          <div class="card-label">Funding</div>
          ${dil||non||nxt ?
          `<div class="money-row" style="margin-top:6px">
            ${dil?`<div><div class="money-amount">${dil}</div><div class="money-label">Dilutive</div></div>`:''}
            ${non?`<div><div class="money-amount">${non}</div><div class="money-label">Non-Dilutive</div></div>`:''}
            ${nxt?`<div><div class="money-amount" style="color:var(--sapphire)">${esc(nxt)}</div><div class="money-label">Upcoming Raise</div></div>`:''}
          </div>` : '<div class="field-empty">No funding data</div>'}
        </div>
        ${supportArr.length ? `
        <div class="card">
          <div class="card-label">Support Requested from TMC</div>
          <div style="display:flex;flex-wrap:wrap;gap:7px;margin-top:8px">
            ${supportArr.map(s=>`<span class="indic-tag">${esc(s)}</span>`).join('')}
          </div>
        </div>` : ''}
        ${milestones.length ? `
        <div class="card">
          <div class="card-label">Upcoming Milestones</div>
          <div class="list-items" style="margin-top:8px">
            ${milestones.map(m=>`<div class="list-item"><div class="list-dot" style="background:var(--cyan)"></div><span>${esc(m)}</span></div>`).join('')}
          </div>
        </div>` : ''}
      </div>
    </div>`;
}


function buildAIReviewTab(app) {
  const rationaleCards = RUBRIC_DIMS.map(d => {
    const score = app.scores?.[d.key] || 0;
    const ratText = app[d.rationale] || '';
    const hasSubs = d.subs.some(s => app[s.k]);

    const tags = hasSubs
      ? d.subs
          .filter(s => app[s.k])
          .map(s => `<span class="mtg-rc-tag"><strong style="color:var(--text)">${s.l}:</strong> ${esc(app[s.k])}</span>`)
          .join('')
      : '';

    const shortText = app[d.rationaleShort] || '';

    return `<div class="mtg-rubric-card" data-s="${score}">
      <div class="mtg-rc-head">
        <div class="mtg-rc-dim">${d.label}</div>
        <span class="mtg-rc-score ${mtgScoreColorClass(score)}">
          ${score}<span style="font-size:14px;font-weight:400;color:var(--text-dim)">/4</span>
        </span>
      </div>
      ${shortText ? `<div class="mtg-rc-short">${esc(shortText)}</div>` : ''}
      ${tags ? `<div class="mtg-rc-tags">${tags}</div>` : ''}
      <div class="mtg-rc-text ${ratText ? '' : 'empty'}">
        ${ratText ? esc(ratText) : '<em style="color:var(--text-dim)">No rationale recorded yet</em>'}
      </div>
    </div>`;
  }).join('');

  const hasRationale = RUBRIC_DIMS.some(d=>app[d.rationale]);
  const regRisks = Array.isArray(app.regulatory_risks)?app.regulatory_risks:[];
  const comRisks = Array.isArray(app.commercial_risks) ?app.commercial_risks :[];

  return `
    ${app.overall_summary?`<div class="section-heading">Investment Summary</div><div class="summary-hero" style="margin-bottom:20px"><div class="narrative-body">${esc(app.overall_summary)}</div></div>`:''}

    <div class="section-heading">Rubric Rationale</div>
    ${hasRationale
      ?`<div class="mtg-rubric-grid">${rationaleCards}</div>`
      :`<div class="card" style="margin-bottom:20px"><div class="narrative-body" style="color:var(--text-dim);font-style:italic">No AI rationale recorded yet.</div></div>`}
      

    ${app.notes_summary?`
    <div class="section-heading" style="margin-top:8px">Additional Notes</div>
    <div class="card" style="margin-bottom:20px">
      <div class="narrative-body" style="font-size:16px;color:var(--text)">${esc(app.notes_summary)}</div>
    </div>` : ''}

    ${regRisks.length||comRisks.length?`
    <div class="section-heading" style="margin-top:8px">Risks</div>
    <div class="detail-grid">
      <div class="card">
        <div class="card-label" style="color:#b07d00">Regulatory Risks</div>
        <div class="list-items">${regRisks.map(r=>`<div class="list-item"><div class="list-dot dot-yellow"></div><span>${esc(r)}</span></div>`).join('')}</div>
      </div>
      <div class="card">
        <div class="card-label" style="color:var(--red)">Commercial Risks</div>
        <div class="list-items">${comRisks.map(r=>`<div class="list-item"><div class="list-dot dot-red"></div><span>${esc(r)}</span></div>`).join('')}</div>
      </div>
    </div>` : ''}

    ${app.recommendation ? `
      <div class="recommendation-card">
        <div class="card-label">Recommendation</div>
        <div class="narrative-body">${esc(app.recommendation)}</div>
      </div>
    ` : ''}

    ${app.analyst_name||app.analysis_date?`
    <div class="analyst-footer">
      <div style="font-size:16px;color:var(--text-dim)">Screened by <strong style="color:var(--text-muted)">${esc(app.analyst_name||'Claude')}</strong>${app.analysis_date?` · ${new Date(app.analysis_date).toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'})}`:''}</div>
    </div>` : ''}`;
}


function initRadarChart(app) {
  if (state.radarChart) { state.radarChart.destroy(); state.radarChart=null; }
  // Pick the visible radarChart canvas — meeting view may duplicate the id
  const allCanvases = document.querySelectorAll('#radarChart');
  let ctx = null;
  for (const c of allCanvases) { if (c.offsetParent !== null) { ctx = c; break; } }
  if (!ctx) ctx = allCanvases[0];
  if (!ctx) return;
  state.radarChart=new Chart(ctx,{type:'radar',data:{labels:RUBRIC_DIMS.map(d=>d.label),datasets:[{label:app.company_name||'',data:RUBRIC_DIMS.map(d=>app.scores?.[d.key]||0),backgroundColor:'rgba(38,100,141,0.12)',borderColor:'#26648D',borderWidth:2,pointBackgroundColor:'#26648D',pointRadius:3}]},
  options: {
    responsive: true,
    maintainAspectRatio: false,
    layout: {
      padding: {
        top: 10,
        right: 20,
        bottom: 28,
        left: 20
      }
    },
    scales: {
      r: {
        min: 0,
        max: 4,
        ticks: {
          stepSize: 1,
          color: '#8fa3b8',
          font: { size: 9 },
          backdropColor: 'transparent'
        },
        grid: { color: '#dde3ec' },
        pointLabels: {
          color: '#4a6580',
          font: { size: 13 },
          padding: 10
        },
        angleLines: { color: '#dde3ec' }
      }
    },
    plugins: {
      legend: { display: false }
    }
  }
  });
}

function updateRadarChart() {
  if (!state.radarChart) return;
  state.radarChart.data.datasets[0].data=RUBRIC_DIMS.map(d=>{const el=document.getElementById(`score-${d.key}`);return el?Math.min(4,Math.max(0,parseInt(el.value)||0)):0;});
  state.radarChart.update();
}


function bindRubricInputs(app) {
  RUBRIC_DIMS.forEach(d=>{
    const el=document.getElementById(`score-${d.key}`); if (!el) return;
    el.addEventListener('input',()=>{
      const val=Math.min(4,Math.max(0,parseInt(el.value)||0));
      el.value=val; updatePips(d.key,val); updateTotalDisplay(); updateRadarChart();
      document.getElementById('unsavedIndicator')?.classList.add('visible');
    });
  });
}


function updatePips(dim, score) {
  const c=document.getElementById(`pips-${dim}`); if (!c) return;
  c.innerHTML=[1,2,3,4].map(i=>`<div class="pip ${i<=score?'filled':''}"></div>`).join('');
}


function updateTotalDisplay() {
  const total=RUBRIC_DIMS.reduce((sum,d)=>{const el=document.getElementById(`score-${d.key}`);return sum+(el?Math.min(4,Math.max(0,parseInt(el.value)||0)):0);},0);
  const el=document.getElementById('totalScoreNum'); if (el) el.textContent=total;
}


function commitSave() {
  const app=state.allApps.find(a=>a.submission_id===state.activeId); if (!app) return;
  const ns={};
  // FIX: was Math.max(1,...)||1 — now consistent with input handler (min 0, not 1)
  RUBRIC_DIMS.forEach(d=>{const el=document.getElementById(`score-${d.key}`);ns[d.key]=el?Math.min(4,Math.max(0,parseInt(el.value)||0)):(app.scores?.[d.key]||0);});
  ns.total=RUBRIC_DIMS.reduce((sum,d)=>sum+(ns[d.key]||0),0);
  saveApplication({...app,scores:ns});
}


function refreshDetail() { if (state.activeId) selectApp(state.activeId,true); }


// ─────────────────────────────────────────────────────────────
// AGENDA TOGGLE
// ─────────────────────────────────────────────────────────────
function toggleAgenda(submissionId) {
  if (state.agendaSet.has(submissionId)) state.agendaSet.delete(submissionId);
  else state.agendaSet.add(submissionId);
  renderQueue();
}

// ─────────────────────────────────────────────────────────────
// SIDEBAR COLLAPSE
// ─────────────────────────────────────────────────────────────
function toggleQueueSidebar() {
  const panel   = document.querySelector('.queue-panel');
  const expandBtn = document.getElementById('queueExpandBtn');
  if (!panel) return;
  const collapsed = panel.classList.toggle('collapsed');
  if (expandBtn) expandBtn.classList.toggle('visible', collapsed);
}