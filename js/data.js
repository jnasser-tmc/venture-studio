// =============================================================
// data.js — Supabase connection, fetch, normalize, save
// =============================================================


function loadConfig() {
  // localStorage values override config.js (lets the UI modal still work)
  try {
    const s = localStorage.getItem(STORAGE_KEY);
    if (s) {
      const saved = JSON.parse(s);
      // Only override fields that were explicitly saved by the user
      Object.keys(saved).forEach(k => {
        if (saved[k]) state.config[k] = saved[k];
      });
    }
  } catch(e) {}
 
  // Populate config modal fields
  document.getElementById('cfgSupabaseUrl').value = state.config.supabaseUrl || '';
  document.getElementById('cfgSupabaseKey').value = state.config.supabaseKey || '';
  const anonEl = document.getElementById('cfgAnonKey'); if (anonEl) anonEl.value = state.config.anonKey || '';
  const logoEl = document.getElementById('cfgLogoUrl'); if (logoEl) logoEl.value = state.config.logoUrl || '';
  if (state.config.logoUrl) applyLogo(state.config.logoUrl);
}
 

function applyLogo(url) {
  const img = document.getElementById('logoImg'), mark = document.getElementById('logoMark');
  if (!img || !url) return;
  img.src = url; img.style.display = 'block'; if (mark) mark.classList.remove('hex-fallback');
}


function saveConfig() {
  const url     = document.getElementById('cfgSupabaseUrl').value.trim();
  const key     = document.getElementById('cfgSupabaseKey').value.trim();
  const anonKey = document.getElementById('cfgAnonKey')?.value.trim() || '';
  const logoUrl = document.getElementById('cfgLogoUrl')?.value.trim() || '';
 
  if (!url || !key)  { showToast('Please enter both a Supabase URL and Service Role Key', true); return; }
  if (!anonKey)      { showToast('Please enter your Supabase Anon Key — required for login', true); return; }
 
  state.config.supabaseUrl = url;
  state.config.supabaseKey = key;
  state.config.anonKey     = anonKey;
  if (logoUrl) state.config.logoUrl = logoUrl;
 
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.config));
  if (logoUrl) applyLogo(logoUrl);
  closeConfig();
 
  // Reconnect both clients with updated credentials
  connectSupabase();
 
  // Hide "setup required" hint on login screen if visible
  const hint = document.getElementById('loginSetupHint');
  if (hint) hint.style.display = 'none';
 
  // Only re-fetch data if already logged in
  if (state.currentUser) {
    fetchApplications().then(() => renderHomeDashboard());
  }
}

function openConfig() {
  document.getElementById('cfgSupabaseUrl').value = state.config.supabaseUrl || '';
  document.getElementById('cfgSupabaseKey').value = state.config.supabaseKey || '';
  const anonEl = document.getElementById('cfgAnonKey'); if (anonEl) anonEl.value = state.config.anonKey || '';
  const logoEl = document.getElementById('cfgLogoUrl'); if (logoEl) logoEl.value = state.config.logoUrl || '';
  document.getElementById('configModal').classList.add('open');
}


function closeConfig() { document.getElementById('configModal').classList.remove('open'); }


function connectSupabase() {
  const { supabaseUrl, supabaseKey, anonKey } = state.config;
  if (!supabaseUrl || !supabaseKey) return false;
 
  try {
    // Data client — service role key, no session management
    state.sbClient = supabase.createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession:     false,
        autoRefreshToken:   false,
        detectSessionInUrl: false,
        storage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      },
      db:     { schema: 'public' },
      global: { fetch: fetch.bind(globalThis) },
    });
 
    // Auth client — anon key, persists session across page reloads
    const authKey = anonKey || supabaseKey; // fallback for first-run before anon key is set
    state.authClient = supabase.createClient(supabaseUrl, authKey, {
      auth: {
        persistSession:     true,
        autoRefreshToken:   true,
        detectSessionInUrl: false,
      },
      db:     { schema: 'public' },
      global: { fetch: fetch.bind(globalThis) },
    });
 
    return true;
  } catch(e) {
    showToast('Supabase connection failed: ' + e.message, true);
    state.sbClient = state.authClient = null;
    return false;
  }
}

function normalizeRow(row) {
  return {
    submission_id:         row.submission_id,
    created_at:            row.submitted_created_at || row.deck_created_at,
    company_name:          row.company_name,
    indication:            row.indications,
    clinical_areas:        Array.isArray(row.clinical_areas) ? row.clinical_areas : [],
    headquarters:          row.headquarters,
    ftes:                  row.ftes,
    founded:               row.founded,
    application_type:      row.application_type,
    development_stage:     row.development_stage,
    ip_status:             row.ip_status,
    investment_stage:      row.investment_stage,
    founder_name:          row.respondent_name || [row.first_name, row.last_name].filter(Boolean).join(' '),
    email:                 row.email,
    tally_description:     row.description || row.tally_description,
    tally_problem:         row.problem,
    tally_solution:        row.tally_solution,
    dilutive_funding:      row.dilutive_funding,
    non_dilutive_funding:  row.non_dilutive_funding,
    upcoming_milestones:   row.upcoming_milestones,
    problem_statement:     row.rubric_problem_statement || row.problem_one_line || row.problem,
    solution:              row.rubric_solution          || row.solution_one_line || row.tally_solution,
    deck_summary:          row.deck_summary,
    market_statement:      row.market_statement,
    how_it_works:          row.how_it_works,
    differentiators:       row.differentiators,
    missing_sections:      row.missing_sections,
    raised_to_date:        formatMoney(row.dilutive_funding, row.non_dilutive_funding),
    next_raise:            row.tally_next_raise || row.rubric_next_raise,
    tam_usd:               row.tam_usd,
    sam_usd:               row.sam_usd,
    som_usd:               row.som_usd,
    market_size:           row.market_size,
    market_tam_usd:        row.market_tam_usd,
    market_growth_rate:    row.market_growth_rate,
    market_source:         row.market_source,
    market_note:           row.market_note,
    market_takeaway:       row.market_takeaway,
    deck_id:               row.deck_id,
    deck_file_url:         row.deck_file_url || row.pitch_deck_url,
    deck_status:           row.deck_status,
    deck_confidence:       row.deck_confidence,
    deck_area:             row.area,
    deck_problem_one_line: row.problem_one_line,
    deck_solution_one_line:row.solution_one_line,
    deck_how_it_works:     row.how_it_works,
    problem_summary:       row.problem_summary,
    solution_summary:      row.solution_summary,
    recommendation:        row.recommendation,
    rubric_indication:     row.rubric_indication,
    device_type:           row.device_type,
    scores: {
      fit:           row.fit_for_accelerator_score || 0,
      tam:           row.future_tam_score          || 0,
      time_horizon:  row.time_horizon_score        || 0,
      team:          row.team_score                || 0,
      data:          row.data_score                || 0,
      differentiator:row.differentiator_score      || 0,
      total:         row.overall_score             || 0,
    },
    fit_rationale:            row.fit_for_accelerator_rationale,
    tam_rationale:            row.future_tam_rationale,
    tam_value_estimate:       row.future_tam_value_estimate,
    time_horizon_rationale:   row.time_horizon_rationale,
    time_horizon_estimate:    row.time_horizon_years_estimate,
    team_rationale:           row.team_rationale,
    team_technical:           row.team_technical_strength,
    team_experience:          row.team_experience_level,
    data_rationale:           row.data_rationale,
    data_strength:            row.data_current_strength,
    data_path:                row.data_path_forward_clarity,
    differentiator_rationale: row.differentiator_rationale,
    fit_rationale_short:             row.fit_rationale_short,
    tam_rationale_short:             row.tam_rationale_short,
    time_horizon_rationale_short:    row.time_horizon_rationale_short,
    team_rationale_short:            row.team_rationale_short,
    data_rationale_short:            row.data_rationale_short,
    differentiator_rationale_short:  row.differentiator_rationale_short,
    differentiator_approach:  row.differentiator_approach_novelty,
    differentiator_tech:      row.differentiator_tech_novelty,
    key_strengths:            row.key_strengths  || [],
    key_concerns:             row.key_concerns   || [],
    overall_confidence:       row.overall_confidence || confidenceLabel(row.deck_confidence),
    overall_summary:          row.overall_summary,
    notes_summary:            row.notes_summary,
    tmc_ecosystem_assessment: row.tmc_ecosystem_assessment,
    regulatory_pathway:       row.regulatory_pathway,
    regulatory_risks:         row.regulatory_risks || [],
    commercial_risks:         row.commercial_risks || [],
    status:                   row.pipeline_status || 'New',
    diligence_stage:          row.diligence_stage || null,
    analyst_name:             row.analyst_name,
    analysis_date:            row.analysis_date,
    _raw: row,
  };
}


async function fetchApplications() {
  if (!state.sbClient) { showNoConnection(); return; }
  try {
    const { data, error } = await state.sbClient.from('screening_full').select('*').order('submitted_created_at',{ascending:false});
    if (error) throw error;
    state.allApps = (data||[]).map(normalizeRow); updateStats(); renderQueue();
  } catch(e) { showToast('Fetch error: '+e.message, true); showNoConnection(); }
}

async function saveApplication(app) {
  if (!state.sbClient) {
    showToast('Not connected — configure Supabase to save changes', true);
    const idx = state.allApps.findIndex(a => a.submission_id === app.submission_id);
    if (idx >= 0) state.allApps[idx] = { ...state.allApps[idx], ...app };
    updateStats();
    renderQueue();
    return;
  }

  try {
    const s = app.scores || {};
    const payload = {
      submission_id:              app.submission_id,
      company_name:               app.company_name,
      indication:                 app.indication,
      problem_statement:          app.problem_statement,
      solution:                   app.solution,
      raised_to_date:             app.raised_to_date,
      next_raise:                 app.next_raise,
      fit_for_accelerator_score:  s.fit || null,
      future_tam_score:           s.tam || null,
      time_horizon_score:         s.time_horizon || null,
      team_score:                 s.team || null,
      data_score:                 s.data || null,
      differentiator_score:       s.differentiator || null,
      overall_score:              s.total || null,
      key_strengths:              app.key_strengths || [],
      key_concerns:               app.key_concerns || [],
      updated_at:                 new Date().toISOString(),
    };

    const { error } = await state.sbClient
      .from('rubric_scores')
      .upsert(payload, { onConflict: 'submission_id' });

    if (error) throw error;

    await fetchApplications();
    if (state.activeId) selectApp(state.activeId, true);

    showToast('✓ Saved to Supabase');
    document.getElementById('unsavedIndicator')?.classList.remove('visible');
  } catch (e) {
    showToast('Save error: ' + e.message, true);
  }
}



function showNoConnection() {
  state.allApps = [];
  ['statTotal','statNew','statReview','statDiligence','statAvg'].forEach(id=>{const el=document.getElementById(id);if(el)el.textContent='—';});
  document.getElementById('queueList').innerHTML=`<div class="queue-empty" style="height:300px;flex-direction:column;gap:12px"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--text-dim)" stroke-width="1.5"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg><div style="text-align:center"><div style="font-weight:600;color:var(--text-muted);margin-bottom:4px">Not connected</div><div style="font-size:13px;color:var(--text-dim)">Click ⚙ Configure to add your Supabase credentials</div></div><button class="btn btn-primary" style="font-size:13px;padding:8px 16px" onclick="openConfig()">⚙ Configure</button></div>`;
}


function updateStats() {
  const total=state.allApps.length, newC=state.allApps.filter(a=>a.status==='New').length, revC=state.allApps.filter(a=>a.status==='In Review').length, dilC=state.allApps.filter(a=>a.diligence_stage).length;
  const sc=state.allApps.map(a=>getTotal(a)).filter(s=>s>0), avg=sc.length?(sc.reduce((a,b)=>a+b,0)/sc.length).toFixed(1):'—';
  const _s=(id,v)=>{const el=document.getElementById(id);if(el)el.textContent=v;};
  _s('statTotal',total); _s('statNew',newC);
  _s('statReview',revC); _s('statDiligence',dilC);
  _s('statAvg',avg);
}


async function fetchLandscapeData(submissionId) {
  if (!state.sbClient) return [];
  try {
    const { data, error } = await state.sbClient.from('competitive_landscape').select('*').eq('submission_id', submissionId).order('entry_type',{ascending:true});
    if (error) throw error;
    return data || [];
  } catch(e) { showToast('Landscape fetch error: '+e.message, true); return []; }
}


async function fetchWorkflow(submissionId) {
  if (!state.sbClient) return null;
  try {
    const { data, error } = await state.sbClient
      .from('application_workflow')
      .select('*')
      .eq('submission_id', submissionId)
      .maybeSingle();
    if (error) throw error;
    return data || null;
  } catch(e) { console.warn('Workflow fetch:', e.message); return null; }
}


async function saveWorkflow(submissionId, fields) {
  if (!state.sbClient) { showToast('Not connected', true); return; }
  try {
    const payload = { submission_id: submissionId, ...fields, updated_at: new Date().toISOString() };
    const { error } = await state.sbClient
      .from('application_workflow')
      .upsert(payload, { onConflict: 'submission_id' });
    if (error) throw error;
    // Sync pipeline_stage to submission_tracker — this is what screening_full view reads
    if (fields.status) {
      await state.sbClient.from('submission_tracker')
        .upsert({
          submission_id: submissionId,
          pipeline_stage: fields.status,
          updated_at: new Date().toISOString()
        }, { onConflict: 'submission_id' });
    }
    state.workflowCache[submissionId] = { ...(state.workflowCache[submissionId]||{}), ...payload };
    showToast('✓ Workflow saved');
    populateDecisionStrip(submissionId);
    // refresh queue + stats
    const idx = state.allApps.findIndex(a => a.submission_id === submissionId);
    if (idx >= 0 && fields.status) state.allApps[idx].status = fields.status;
    updateStats(); renderQueue();
  } catch(e) { showToast('Workflow save error: ' + e.message, true); }
}


async function fetchAllWorkflows() {
  if (!state.sbClient) return [];
  try {
    const { data, error } = await state.sbClient.from('application_workflow').select('*');
    if (error) throw error;
    return data || [];
  } catch(e) { console.warn('Workflow list fetch:', e.message); return []; }
}


async function fetchTrackerData() {
  if (!state.sbClient) return [];
  try {
    const{data,error}=await state.sbClient.from('submission_tracker_sla').select('*').order('submitted_at',{ascending:false});
    if (error) throw error; return data||[];
  } catch(e){console.warn('Tracker fetch error:',e.message);return[];}
}


async function toggleReplied(submissionId, newReplied) {
  if (!state.sbClient) { showToast('Not connected', true); return; }
  try {
    // FIX: was .update() — silently fails when no row exists yet.
    // .upsert() creates the row if missing, updates if present.
    const { error } = await state.sbClient
      .from('submission_tracker')
      .upsert(
        { submission_id: submissionId, replied: newReplied, updated_at: new Date().toISOString() },
        { onConflict: 'submission_id' }
      );
    if (error) throw error;
    showToast(newReplied ? '✓ Marked as replied' : 'Marked as not replied');
    await renderHomeDashboard();
  } catch(e) { showToast('Error: ' + e.message, true); }
}


async function saveTrackerNote(submissionId, notes) {
  if (!state.sbClient) return;
  try {
    await state.sbClient
      .from('submission_tracker')
      .upsert(
        { submission_id: submissionId, notes, updated_at: new Date().toISOString() },
        { onConflict: 'submission_id' }
      );
  } catch(e) { console.warn('Note save error:', e.message); }
}

// FIX: Use authClient (authenticated session) instead of sbClient (no session).
// sbClient uses the service role key with no persisted session — if a team member
// has not configured the service role key correctly, writes to member_votes fail
// with 401 because RLS requires an authenticated role. authClient carries the
// logged-in user's session and always satisfies the authenticated_full_access policy.
async function saveVote(submissionId, vote) {
  if (!state.authClient || !state.currentUser) return;
  try {
    await state.authClient.from('member_votes').upsert({
      user_id:       state.currentUser.id,
      user_email:    state.currentUser.email,
      submission_id: submissionId,
      vote,
      voted_at:      new Date().toISOString(),
    }, { onConflict: 'user_id,submission_id' });
  } catch(e) { console.warn('[saveVote]', e.message); }
}

async function clearVote(submissionId) {
  if (!state.authClient || !state.currentUser) return;
  try {
    await state.authClient.from('member_votes')
      .delete()
      .eq('user_id', state.currentUser.id)
      .eq('submission_id', submissionId);
  } catch(e) { console.warn('[clearVote]', e.message); }
}

async function fetchAllVotesForSubmission(submissionId) {
  if (!state.authClient) return [];
  try {
    const { data, error } = await state.authClient
      .from('member_votes')
      .select('user_email, vote, voted_at')
      .eq('submission_id', submissionId);
    if (error) throw error;
    return data || [];
  } catch(e) { console.warn('[fetchAllVotes]', e.message); return []; }
}

async function loadVotes() {
  if (!state.authClient || !state.currentUser) return;
  try {
    const { data, error } = await state.authClient
      .from('member_votes')
      .select('submission_id, vote')
      .eq('user_id', state.currentUser.id);
    if (error) throw error;
    state.votes = {};
    (data || []).forEach(r => { state.votes[r.submission_id] = r.vote; });
  } catch(e) { console.warn('[loadVotes]', e.message); }
}