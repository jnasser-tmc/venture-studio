// =============================================================
// meeting.js — Meeting mode: sidebar, navigation, all tabs
// =============================================================

// MEETING MODE
// ─────────────────────────────────────────────────────────────
function getMtgApps(){
  // FIX: was [...allApps] — bare allApps is undefined after state refactor
  const inAgenda  = [...state.allApps].filter(a => state.agendaSet.has(a.submission_id));
  const notAgenda = [...state.allApps].filter(a => !state.agendaSet.has(a.submission_id)).sort((a,b)=>getTotal(b)-getTotal(a));
  return [...inAgenda, ...notAgenda];
}
function buildMtgSidebar(){
  const nav=document.getElementById('mtg-sidebar');
  nav.querySelectorAll('.mtg-co-item').forEach(e=>e.remove());
  state.meeting.apps=getMtgApps();
  state.meeting.apps.forEach((c,i)=>{
    const el=document.createElement('div');
    el.className='mtg-sb-item mtg-co-item';el.id='mtg-sb-'+i;el.onclick=()=>mtgGoTo(i);
    el.innerHTML='<span class="mtg-sb-score">'+getTotal(c)+'</span><div class="mtg-sb-name">'+esc(c.company_name||c.founder_name||'Unnamed')+'</div><div class="mtg-sb-ind">'+esc(c.indication||'—')+'</div>';
    nav.appendChild(el);
  });
}
function mtgGoTo(idx){
  state.meeting.idx=idx;state.meeting.tab=0;
  document.querySelectorAll('.mtg-sb-item').forEach(e=>e.classList.remove('active'));
  const el=document.getElementById(idx===-1?'mtg-sb--1':'mtg-sb-'+idx);if(el)el.classList.add('active');
  updateMtgHeader();updateMtgDots();updateMtgFooter();renderMtgContent();
}
function setMtgTab(t){state.meeting.tab=t;updateMtgHeader();renderMtgContent();updateMtgFooter();}
function mtgNavNext(){if(state.meeting.idx===-1){mtgGoTo(0);return;}if(state.meeting.tab<3){setMtgTab(state.meeting.tab+1);return;}if(state.meeting.idx<state.meeting.apps.length-1)mtgGoTo(state.meeting.idx+1);}
function mtgNavPrev(){
  if(state.meeting.idx===-1)return;
  if(state.meeting.tab>0){setMtgTab(state.meeting.tab-1);return;}
  if(state.meeting.idx>0){const ni=state.meeting.idx-1;mtgGoTo(ni);state.meeting.tab=3;updateMtgHeader();renderMtgContent();updateMtgFooter();}
  else mtgGoTo(-1);
}
function updateMtgHeader(){
  const hdr=document.getElementById('mtg-co-header');
  if(state.meeting.idx===-1){hdr.style.display='none';const s=document.getElementById('mtg-decision-strip');if(s)s.style.display='none';return;}
  hdr.style.display='block';
  const app=state.meeting.apps[state.meeting.idx];if(!app)return;
  document.getElementById('mtg-co-name').textContent=app.company_name||'Unnamed Company';
  document.getElementById('mtg-co-product').textContent=app.indication||'—';
  document.getElementById('mtg-co-badges').innerHTML=[
    app.founder_name   ?'<div class="mtg-badge">👤 '+esc(app.founder_name)+'</div>':'',
    app.raised_to_date ?'<div class="mtg-badge"><strong>Raised:</strong> '+esc(app.raised_to_date)+'</div>':'',
    app.next_raise     ?'<div class="mtg-badge"><strong>Next:</strong> '+esc(app.next_raise)+'</div>':'',
    app.development_stage?'<div class="mtg-badge">'+esc(app.development_stage)+'</div>':'',
    app.headquarters   ?'<div class="mtg-badge">📍 '+esc(app.headquarters)+'</div>':'',
    app.deck_file_url  ?'<a class="mtg-badge" href="'+esc(app.deck_file_url)+'" target="_blank" style="color:var(--cyan);text-decoration:none">📄 Pitch Deck ↗</a>':'',
  ].join('');
  document.getElementById('mtg-score-num').textContent=getTotal(app);
  const confEl=document.getElementById('mtg-conf-badge');
  confEl.textContent=(app.overall_confidence||'')+' Confidence';
  const cl=confClass(app.overall_confidence);
  confEl.className='mtg-conf-badge '+(cl==='conf-high'?'mtg-conf-high':cl==='conf-medium'?'mtg-conf-med':cl==='conf-low'?'mtg-conf-low':'');
  [0,1,2,3].forEach(i=>{const btn=document.getElementById('mtg-tab-'+i);btn.classList.toggle('active',i===state.meeting.tab);btn.querySelector('.mtg-tab-num').style.background=i===state.meeting.tab?'var(--indigo)':'var(--border)';btn.querySelector('.mtg-tab-num').style.color=i===state.meeting.tab?'#fff':'var(--text-muted)';});
  populateMtgDecisionStrip(app.submission_id);
}
function updateMtgDots(){
  document.getElementById('mtg-dots').innerHTML='<button class="mtg-fn-dot'+(state.meeting.idx===-1?' active':'')+'" onclick="mtgGoTo(-1)" title="Overview"></button>'+state.meeting.apps.map((_,i)=>'<button class="mtg-fn-dot'+(state.meeting.idx===i?' active':'')+'" onclick="mtgGoTo('+i+')"></button>').join('');
}
function updateMtgFooter(){
  document.getElementById('mtg-prev').disabled=(state.meeting.idx===-1);
  document.getElementById('mtg-next').disabled=(state.meeting.idx===state.meeting.apps.length-1&&state.meeting.tab===3);
  document.getElementById('mtg-pos').textContent=state.meeting.idx>=0?(state.meeting.idx+1)+'/'+state.meeting.apps.length:'Overview';
  const tdEl=document.getElementById('mtg-tab-dots');
  if(state.meeting.idx>=0)tdEl.innerHTML=[0,1,2,3].map(i=>'<button class="mtg-fn-tab-dot'+(state.meeting.tab===i?' active':'')+'" onclick="setMtgTab('+i+')"></button>').join('');
  else tdEl.innerHTML='';
  document.getElementById('mtg-next').textContent=state.meeting.idx===-1?'Begin →':state.meeting.tab<3?'Next Tab →':state.meeting.idx<state.meeting.apps.length-1?'Next Company →':'Done';
}
async function renderMtgContent(){
  const el=document.getElementById('mtg-tab-content');el.scrollTop=0;
  if(state.meeting.idx===-1){renderMtgCover(el);return;}
  const app=state.meeting.apps[state.meeting.idx];if(!app)return;
  if(state.meeting.tab===0)el.innerHTML=buildMtgSummaryTab(app);
  else if(state.meeting.tab===1)el.innerHTML=buildMtgApplicationTab(app);
  else if(state.meeting.tab===2)el.innerHTML=buildMtgAIReviewTab(app);
  else{
    const sid=app.submission_id;
    if(state.meeting.landscapeCache[sid]){el.innerHTML=buildMtgLandscapeTab(state.meeting.landscapeCache[sid],app);return;}
    el.innerHTML='<div class="landscape-loading"><div class="loading-spinner lg"></div><span style="font-size:18px">Loading landscape…</span></div>';
    const rows=await fetchLandscapeData(sid);state.meeting.landscapeCache[sid]=rows;el.innerHTML=buildMtgLandscapeTab(rows,app);
  }
}
function renderMtgCover(el){
  const rows=state.meeting.apps.map((app,i)=>{
    const pct=Math.round((getTotal(app)/24)*100),cl=confClass(app.overall_confidence);
    const cc=cl==='conf-high'?'var(--may-green)':cl==='conf-medium'?'#d4a000':cl==='conf-low'?'var(--red)':'var(--text-dim)';
    return'<div class="mtg-cover-card" onclick="mtgGoTo('+i+')"><div class="mtg-cc-name">'+esc(app.company_name||app.founder_name||'Unnamed')+'</div><div class="mtg-cc-ind">'+esc(app.indication||'—')+'</div><div style="display:flex;align-items:center;justify-content:space-between"><div><span class="mtg-cc-score">'+getTotal(app)+'</span><span class="mtg-cc-max"> /24</span></div><div style="font-size:14px;font-weight:600;color:'+cc+'">'+(app.overall_confidence||'')+'</div></div><div class="mtg-cc-bar"><div class="mtg-cc-bar-fill" style="width:'+pct+'%"></div></div></div>';
  }).join('');
  el.innerHTML='<div id="mtg-cover" style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;padding:40px;gap:28px"><div class="mtg-cover-title">Venture Studio @ Medical Device Labs<br>Screening Committee</div><div class="mtg-cover-sub">Select a company to begin, or press Next</div><div class="mtg-cover-grid">'+rows+'</div></div>';
}
function mtgScoreColorClass(s){return s===4?'mtg-s4c':s===3?'mtg-s3c':s===2?'mtg-s2c':'mtg-s1c';}


function buildMtgSummaryTab(app){
  const strengths=Array.isArray(app.key_strengths)?app.key_strengths:[];
  const concerns =Array.isArray(app.key_concerns) ?app.key_concerns :[];
  const tmc = app.tmc_ecosystem_assessment || '';

  const sR = strengths.map(s=>`<div class="mtg-bullet-row"><span class="mtg-bico mtg-bico-g">▶</span><span class="mtg-btext">${esc(s)}</span></div>`).join('')
    || '<div style="font-size:18px;color:var(--text-dim);font-style:italic">Not yet screened</div>';
  const cR = concerns.map(s=>`<div class="mtg-bullet-row"><span class="mtg-bico mtg-bico-r">▶</span><span class="mtg-btext">${esc(s)}</span></div>`).join('')
    || '<div style="font-size:18px;color:var(--text-dim);font-style:italic">Not yet screened</div>';

  return `
    ${app.deck_summary ? `
    <div class="section-card" style="margin-bottom:20px">
      <div class="sc-label">Summary</div>
      <div class="sc-text" style="font-size:18px">${esc(app.deck_summary)}</div>
    </div>` : ''}

    ${app.overall_summary ? `
    <div class="mtg-invest-summary">
      <div class="mtg-is-label">Investment Summary — AI Screening</div>
      <div class="mtg-is-text">${esc(app.overall_summary)}</div>
    </div>` : ''}

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px">
      <div class="section-card">
        <div class="sc-label">Problem</div>
        <div class="sc-text" style="font-size:18px">${esc(app.problem_summary||app.deck_problem_one_line||app.problem_statement||'—')}</div>
      </div>
      <div class="section-card">
        <div class="sc-label">Solution</div>
        <div class="sc-text" style="font-size:18px">${esc(app.solution_summary||app.deck_solution_one_line||app.solution||'—')}</div>
      </div>
    </div>

    <div class="mtg-summary-grid">
      <div style="display:flex;flex-direction:column;gap:16px">
        <div class="section-card"><div class="sc-label">Key Strengths</div>${sR}</div>
        <div class="section-card"><div class="sc-label">Key Concerns</div>${cR}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:16px">
        ${tmc?`<div class="section-card" style="border-left:3px solid var(--cyan)"><div class="sc-label" style="color:var(--sapphire)">TMC Ecosystem Connection</div><div class="sc-text" style="font-size:18px">${esc(tmc)}</div></div>`:''}
        ${app.regulatory_pathway?`<div class="section-card"><div class="sc-label">Regulatory Pathway</div><div class="sc-text" style="font-size:14px">${esc(app.regulatory_pathway)}</div></div>`:''}
      </div>
    </div>`;
}
function buildMtgApplicationTab(app){
  const milestones=app.upcoming_milestones?(typeof app.upcoming_milestones==='string'?app.upcoming_milestones.split('\n').filter(Boolean):Array.isArray(app.upcoming_milestones)?app.upcoming_milestones:[]):[];
  const mItems=milestones.length?milestones.map(m=>`<div class="mtg-ms-item"><div class="mtg-ms-dot"></div><div class="mtg-ms-text">${esc(m.trim())}</div></div>`).join(''):'<div style="font-size:18px;color:var(--text-dim);font-style:italic">Not provided</div>';
  const supportArr=app._raw?.support?(Array.isArray(app._raw.support)?app._raw.support:[app._raw.support]):[];
  const sTags=supportArr.length?supportArr.map(s=>`<span class="mtg-sup-tag">${esc(s)}</span>`).join(''):'<span style="color:var(--text-dim);font-size:14px;font-style:italic">Not specified</span>';
  const clinicians=app._raw?.clinicians||app._raw?.clincian_engagement||'';
  const fv=v=>v?`<span class="mtg-kv-val">${esc(v)}</span>`:`<span class="mtg-kv-val" style="color:var(--text-dim);font-style:italic">Not provided</span>`;
  const dA=app._raw?.dilutive_funding,nA=app._raw?.non_dilutive_funding;
  const dStr=dA?`$${Number(dA)>=1e6?(Number(dA)/1e6).toFixed(1)+'M':Number(dA)>=1e3?(Number(dA)/1e3).toFixed(0)+'K':dA} dilutive`:'';
  const nStr=nA?`$${Number(nA)>=1e6?(Number(nA)/1e6).toFixed(1)+'M':Number(nA)>=1e3?(Number(nA)/1e3).toFixed(0)+'K':nA} non-dilutive`:'';
  const rStr=[dStr,nStr].filter(Boolean).join(' + ')||app.raised_to_date||'—';
  return`<div class="mtg-app-grid">
    <div class="section-card"><div class="sc-label">Problem — In Their Words</div><div class="sc-text" style="font-style:italic;color:var(--text-muted)">"${esc(app.tally_problem||app.problem_statement||'—')}"</div></div>
    <div class="section-card"><div class="sc-label">Solution — In Their Words</div><div class="sc-text" style="font-style:italic;color:var(--text-muted)">"${esc(app.tally_solution||app.solution||'—')}"</div></div>
    <div class="section-card"><div class="sc-label">Company Details</div>
      <div class="mtg-kv-row"><span class="mtg-kv-key">Type</span>${fv(app.application_type)}</div>
      <div class="mtg-kv-row"><span class="mtg-kv-key">Stage</span>${fv(app.development_stage)}</div>
      <div class="mtg-kv-row"><span class="mtg-kv-key">IP Status</span>${fv(app.ip_status)}</div>
      <div class="mtg-kv-row"><span class="mtg-kv-key">Last Raise</span>${fv(rStr)}</div>
      <div class="mtg-kv-row"><span class="mtg-kv-key">Next Raise</span><span class="mtg-kv-val"><b>${esc(app.next_raise||'—')}</b></span></div>
      ${clinicians?`<div class="mtg-kv-row"><span class="mtg-kv-key">Clinicians</span>${fv(clinicians)}</div>`:''}
    </div>
    <div class="section-card">
      <div class="sc-label" style="margin-bottom:14px">Support Requested from TMC</div>
      <div class="mtg-sup-grid" style="margin-bottom:20px">${sTags}</div>
      <div class="sc-label">Upcoming Milestones</div>${mItems}
    </div>
  </div>`;
}

// ── MEETING AI REVIEW — notes_summary + analysis_date
function buildMtgAIReviewTab(app){
  const dimLabels={fit:'Fit for Accelerator',tam:'Future TAM',time_horizon:'Time Horizon',team:'Team',data:'Data',differentiator:'Differentiator'};
  const cards=RUBRIC_DIMS.map(d=>{
    const score=app.scores?.[d.key]||0,ratText=app[d.rationale]||'',hasSubs=d.subs.some(s=>app[s.k]);
    const tags=hasSubs?d.subs.filter(s=>app[s.k]).map(s=>`<span class="mtg-rc-tag"><strong style="color:var(--text)">${s.l}:</strong> ${esc(app[s.k])}</span>`).join(''):'';
    return`<div class="mtg-rubric-card" data-s="${score}">
      <div class="mtg-rc-head"><div class="mtg-rc-dim">${dimLabels[d.key]||d.key}</div>
        <span class="mtg-rc-score ${mtgScoreColorClass(score)}">${score}<span style="font-size:14px;font-weight:400;color:var(--text-dim)">/4</span></span></div>
      ${tags?`<div class="mtg-rc-tags">${tags}</div>`:''}
      <div class="mtg-rc-text ${ratText?'':'empty'}">${ratText?esc(ratText):'<em style="color:var(--text-dim)">No rationale recorded yet</em>'}</div>
    </div>`;
  }).join('');
  const regRisks=Array.isArray(app.regulatory_risks)?app.regulatory_risks:[],comRisks=Array.isArray(app.commercial_risks)?app.commercial_risks:[];
  return`
    ${app.overall_summary?`<div class="mtg-invest-summary"><div class="mtg-is-label">Investment Summary — AI Screening</div><div class="mtg-is-text">${esc(app.overall_summary)}</div></div>`:''}
    <div class="mtg-rubric-grid">${cards}</div>
    ${regRisks.length||comRisks.length?`
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:4px;margin-bottom:20px">
      <div class="section-card"><div class="sc-label" style="color:#b07d00">Regulatory Risks</div>
        ${regRisks.map(r=>`<div class="mtg-risk-item"><span class="mtg-risk-tag mtg-rt-reg">Reg</span><span class="mtg-risk-text">${esc(r)}</span></div>`).join('')||'<div style="font-size:14px;color:var(--text-dim)">None identified</div>'}
      </div>
      <div class="section-card"><div class="sc-label" style="color:var(--red)">Commercial Risks</div>
        ${comRisks.map(r=>`<div class="mtg-risk-item"><span class="mtg-risk-tag mtg-rt-com">Commercial</span><span class="mtg-risk-text">${esc(r)}</span></div>`).join('')||'<div style="font-size:14px;color:var(--text-dim)">None identified</div>'}
      </div>
    </div>`:''}
    ${app.notes_summary?`<div class="section-card" style="margin-bottom:20px"><div class="sc-label">Analyst Notes</div><div class="sc-text" style="font-size:18px">${esc(app.notes_summary)}</div></div>`:''}
    ${app.analyst_name||app.analysis_date?`<div style="font-size:14px;color:var(--text-dim);padding:8px 0">Screened by <strong style="color:var(--text-muted)">${esc(app.analyst_name||'Claude')}</strong>${app.analysis_date?` · ${esc(app.analysis_date)}`:''}</div>`:''}`;
}

function buildMtgLandscapeTab(rows,app){
  if(!rows||!rows.length)return'<div class="landscape-empty"><div class="landscape-empty-hex"></div><div style="font-weight:600;color:var(--text-muted)">No landscape data yet</div><div style="font-size:14px;color:var(--text-dim)">Run a screening to populate the competitive landscape.</div></div>';
  const soc=rows.find(r=>r.entry_type==='standard_of_care');
  const all=[...rows.filter(r=>r.entry_type==='direct'),...rows.filter(r=>r.entry_type==='indirect')];
  const assessment=rows.find(r=>r.entry_type==='competitive_assessment');
  const compRows=all.map(c=>{
    const tl=c.entry_type==='direct'?'Direct':'Indirect';
    const tc=c.entry_type==='direct'?'var(--red)':'var(--sapphire)';
    return`<div class="mtg-comp-row"><div class="mtg-comp-top"><div style="font-weight:700;font-size:18px">${esc(c.company_name||'Unknown')}</div><span style="font-size:14px;font-weight:700;color:${tc};background:${tc}1a;padding:3px 10px;border-radius:4px">${tl}</span></div>${c.mechanism_approach?`<div style="font-size:17px;color:var(--text-muted);margin-top:6px">${esc(c.mechanism_approach)}</div>`:''}</div>`;
  }).join('');
  const rI=Array.isArray(app.regulatory_risks)&&app.regulatory_risks.length?app.regulatory_risks.map(r=>`<div class="mtg-risk-item"><span class="mtg-risk-tag mtg-rt-reg">Reg</span><span class="mtg-risk-text">${esc(r)}</span></div>`).join(''):'<div style="font-size:14px;color:var(--text-dim)">None identified</div>';
  const cI=Array.isArray(app.commercial_risks)&&app.commercial_risks.length?app.commercial_risks.map(r=>`<div class="mtg-risk-item"><span class="mtg-risk-tag mtg-rt-com">Commercial</span><span class="mtg-risk-text">${esc(r)}</span></div>`).join(''):'<div style="font-size:14px;color:var(--text-dim)">None identified</div>';
  return`${soc?`<div class="section-card" style="margin-bottom:20px"><div class="sc-label">Standard of Care</div><div class="sc-text" style="font-size:18px">${esc(soc.company_name||soc.mechanism_approach||'—')}</div>${soc.notes?`<div class="sc-text" style="margin-top:8px">${esc(soc.notes)}</div>`:''}</div>`:''}
    ${all.length?`<div class="section-card" style="margin-bottom:20px"><div class="sc-label">Competitive Landscape (${all.length})</div>${compRows}</div>`:''}
    ${assessment?`<div class="section-card" style="margin-bottom:20px"><div class="sc-label">Competitive Assessment</div><div class="sc-text">${esc(assessment.assessment_text)}</div></div>`:''}
    <div class="mtg-landscape-grid">
      <div class="section-card"><div class="sc-label">Regulatory Pathway</div>${app.regulatory_pathway?`<div class="sc-text" style="margin-bottom:16px">${esc(app.regulatory_pathway)}</div>`:''}<div class="sc-label" style="margin-top:4px">Regulatory Risks</div>${rI}</div>
      <div class="section-card"><div class="sc-label">Commercial Risks</div>${cI}</div>
    </div>`;
}

async function switchToMeeting(){
  switchView('meeting');
  // Ensure workflows are loaded before building sidebar
  if (!state.allWorkflows.length) {
    const wfs = await fetchAllWorkflows();
    state.allWorkflows = wfs;
    wfs.forEach(wf => {
      state.workflowCache[wf.submission_id] = wf;
      const a = state.allApps.find(x => x.submission_id === wf.submission_id);
      if (a && wf.status) a.status = wf.status;
    });
  }
  state.meeting.apps=getMtgApps(); buildMtgSidebar(); mtgGoTo(-1);
}
document.addEventListener('keydown',e=>{
  if(state.currentView!=='meeting')return;
  if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA')return;
  if(e.key==='ArrowRight'||e.key==='ArrowDown'){e.preventDefault();mtgNavNext();}
  if(e.key==='ArrowLeft' ||e.key==='ArrowUp')  {e.preventDefault();mtgNavPrev();}
  if(e.key==='1')setMtgTab(0);if(e.key==='2')setMtgTab(1);if(e.key==='3')setMtgTab(2);if(e.key==='4')setMtgTab(3);
});