// =============================================================
// workflow.js — Decision strip (unified), workflow tab, owner multi-select
// Shared by both Review mode and Meeting mode
// =============================================================


// ── Owner multi-select ───────────────────────────────────────
function toggleOwnerDropdown() {
  const dd = document.getElementById('ds-owner-dropdown');
  if (dd) dd.classList.toggle('open');
}

document.addEventListener('click', e => {
  const wrap = document.getElementById('ds-owner-wrap');
  if (wrap && !wrap.contains(e.target)) {
    const dd = document.getElementById('ds-owner-dropdown');
    if (dd) dd.classList.remove('open');
  }
});

function toggleOwner(name) {
  const idx = state.selectedOwners.indexOf(name);
  if (idx >= 0) state.selectedOwners.splice(idx, 1);
  else state.selectedOwners.push(name);
  renderOwnerDisplay();
}

function renderOwnerDisplay() {
  const display = document.getElementById('ds-owner-display');
  if (!display) return;
  display.innerHTML = state.selectedOwners.length === 0
    ? '<span style="color:var(--text-dim)">Assign…</span>'
    : state.selectedOwners.map(n => `<span class="ds-owner-chip">${n}</span>`).join('');
  TEAM_MEMBERS.forEach(n => {
    const el = document.getElementById('ds-owner-check-' + n);
    if (el) el.classList.toggle('checked', state.selectedOwners.includes(n));
  });
}

function setOwnerSelection(val) {
  if (!val) state.selectedOwners = [];
  else if (Array.isArray(val)) state.selectedOwners = val.filter(Boolean);
  else state.selectedOwners = String(val).split(',').map(s=>s.trim()).filter(Boolean);
  renderOwnerDisplay();
}

// ── Unified decision strip populate ─────────────────────────
// Works for both review (prefix="ds") and meeting (prefix="mtg-ds")
function populateStripForId(submissionId, prefix) {
  const wf  = state.workflowCache[submissionId] || {};
  const app = state.allApps.find(a => a.submission_id === submissionId);
  const status = wf.status || app?.status || 'New';

  const sel = document.getElementById(prefix + 'status');
  if (sel) {
    sel.value = status;
    sel.style.color = STATUS_COLORS[status] || 'var(--text)';
    sel.style.fontWeight = status !== 'New' ? '600' : '400';
  }
  setOwnerSelection(wf.owner || '');
  const ns = document.getElementById(prefix + 'next-step'); if (ns) ns.value = wf.next_step || '';
  const dd = document.getElementById(prefix + 'due-date');  if (dd) dd.value = wf.due_date  || '';
}

function populateDecisionStrip(submissionId) {
  populateStripForId(submissionId, 'ds-');
}

function populateMtgDecisionStrip(submissionId) {
  const strip = document.getElementById('mtg-decision-strip');
  if (!strip) return;
  if (!submissionId) { strip.style.display = 'none'; return; }
  strip.style.display = 'flex';
  populateStripForId(submissionId, 'mtg-ds-');
}

// ── Unified workflow save ─────────────────────────────────────
function readStripValues(prefix) {
  return {
    status:   document.getElementById(prefix + 'status')?.value    || 'New',
    owner:    state.selectedOwners.join(', '),
    next_step:document.getElementById(prefix + 'next-step')?.value?.trim() || '',
    due_date: document.getElementById(prefix + 'due-date')?.value   || null,
    last_discussed: new Date().toISOString(),
  };
}

function applyWorkflowSave(submissionId, values) {
  state.workflowCache[submissionId] = { ...(state.workflowCache[submissionId]||{}), ...values };
  saveWorkflow(submissionId, values);
  const idx = state.allApps.findIndex(a => a.submission_id === submissionId);
  if (idx >= 0) state.allApps[idx].status = values.status;
  updateStats(); renderQueue();
}

function commitWorkflowSave() {
  if (!state.activeId) return;
  const values = readStripValues('ds-');
  applyWorkflowSave(state.activeId, values);
  if (state.activeTab === 'workflow') {
    const app = state.allApps.find(a => a.submission_id === state.activeId);
    if (app) document.getElementById('panelWorkflow').innerHTML = buildWorkflowTab(app);
  }
}

function commitMtgWorkflowSave() {
  const app = state.meeting.apps[state.meeting.idx];
  if (!app) return;
  const values = readStripValues('mtg-ds-');
  applyWorkflowSave(app.submission_id, values);
  showToast('✓ Decision saved');
}

function onDsStatusChange(val) {
  const sel = document.getElementById('ds-status');
  if (sel) { sel.style.color = STATUS_COLORS[val] || 'var(--text)'; sel.style.fontWeight = val !== 'New' ? '600' : '400'; }
}
function onMtgDsStatusChange(val) {
  const sel = document.getElementById('mtg-ds-status');
  if (sel) { sel.style.color = STATUS_COLORS[val] || 'var(--text)'; sel.style.fontWeight = val !== 'New' ? '600' : '400'; }
}

function saveWorkflowNotes() {
  if (!state.activeId) return;
  const notes = document.getElementById('workflow-notes')?.value;
  if (notes === undefined || notes === null) return;
  state.workflowCache[state.activeId] = { ...(state.workflowCache[state.activeId]||{}), notes };
  saveWorkflow(state.activeId, { ...(state.workflowCache[state.activeId]||{}), notes });
}

// ── Workflow tab builder ──────────────────────────────────────
function buildWorkflowTab(app) {
  const wf = state.workflowCache[app.submission_id] || {};
  const status    = wf.status    || app.status || 'New';
  const owner     = wf.owner     || '';
  const next_step = wf.next_step || '';
  const due_date  = wf.due_date  || '';
  const ld = wf.last_discussed ? new Date(wf.last_discussed).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}) : null;
  const dueFmt = due_date ? new Date(due_date+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) : null;
  const statusColor = STATUS_COLORS[status] || 'var(--text)';

  return `
    <div class="detail-grid" style="margin-bottom:20px">
      <div class="card">
        <div class="card-label">Current Status</div>
        <div style="display:flex;flex-direction:column;gap:10px;margin-top:4px">
          <span style="font-size:18px;font-weight:700;color:${statusColor}">${esc(status)}</span>
          ${owner?`<div style="font-size:14px;color:var(--text-muted)">Owner: <strong>${esc(owner)}</strong></div>`:''}
          ${ld?`<div style="font-size:14px;color:var(--text-dim)">Last discussed: ${ld}</div>`:''}
        </div>
      </div>
      <div class="card">
        <div class="card-label">Next Step</div>
        <div style="margin-top:4px">
          ${next_step?`<div style="font-size:18px;color:var(--text);line-height:1.5;margin-bottom:8px">${esc(next_step)}</div>`:'<div style="font-size:14px;color:var(--text-dim);font-style:italic">No next step set</div>'}
          ${dueFmt?`<div style="font-size:14px;color:var(--text-dim)">Due: <strong style="color:var(--text)">${dueFmt}</strong></div>`:''}
        </div>
      </div>
    </div>

    <div class="workflow-notes-wrap">
      <div class="card-label" style="margin-bottom:12px">Meeting Notes</div>
      <textarea
        class="workflow-notes-textarea"
        id="workflow-notes"
        placeholder="Add meeting notes, open questions, discussion points…"
        onblur="saveWorkflowNotes()"
      >${esc(wf.notes||'')}</textarea>
      <div class="workflow-meta">
        <span class="workflow-meta-left">${ld?`Last saved ${ld}`:'Not yet saved'}</span>
        <button class="btn btn-secondary" style="padding:5px 14px;font-size:14px" onclick="saveWorkflowNotes();showToast('Notes saved')">Save Notes</button>
      </div>
    </div>`;
}