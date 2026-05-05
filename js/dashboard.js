// =============================================================
// dashboard.js — Home dashboard rendering
// =============================================================

// Persist sort state across re-renders
if (!window._trackerSort) window._trackerSort = { col: null, dir: 'asc' };
if (!window._trackerFilter) window._trackerFilter = { type: 'all', status: 'all' };

function _setTrackerSort(col) {
  if (window._trackerSort.col === col) {
    window._trackerSort.dir = window._trackerSort.dir === 'asc' ? 'desc' : 'asc';
  } else {
    window._trackerSort.col = col;
    window._trackerSort.dir = 'asc';
  }
  renderHomeDashboard();
}

function _setTrackerFilter(col, val) {
  window._trackerFilter[col] = val;
  renderHomeDashboard();
}

async function renderHomeDashboard() {
  if (!state.sbClient&&state.config.supabaseUrl&&state.config.supabaseKey){connectSupabase();if(state.sbClient&&!state.allApps.length)await fetchApplications();}
  if (!state.sbClient){document.getElementById('homeContent').innerHTML='<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:300px;gap:14px;color:var(--text-dim)"><div style="font-size:18px;font-weight:600;color:var(--text-muted)">Not connected</div><div style="font-size:14px">Click ⚙ Configure to add your Supabase credentials</div><button class="btn btn-primary" onclick="openConfig()">⚙ Configure</button></div>';return;}
  const [tracker, workflows] = await Promise.all([fetchTrackerData(), fetchAllWorkflows()]);
  state.trackerData = tracker; state.allWorkflows = workflows;
  workflows.forEach(wf => { state.workflowCache[wf.submission_id]=wf; const a=state.allApps.find(x=>x.submission_id===wf.submission_id); if(a&&wf.status)a.status=wf.status; });
  const apps=state.allApps, wfMap={}; workflows.forEach(w=>{ wfMap[w.submission_id]=w; });
  const now=new Date(), today=now.toISOString().slice(0,10);
  const established=apps.filter(a=>a.application_type==='Established Company');
  const earlyIdea=apps.filter(a=>a.application_type==='Early Idea');
  const newApps=apps.filter(a=>['New','In Review'].includes(a.status));
  const inDiligence=apps.filter(a=>['Active Diligence','Deep Diligence','Initial Call'].includes(a.status));
  const passed=apps.filter(a=>a.status==='Pass');
  const screened=apps.filter(a=>getTotal(a)>0);
  const avgScore=screened.length?(screened.reduce((s,a)=>s+getTotal(a),0)/screened.length).toFixed(1):'—';
  const inReview=apps.filter(a=>['In Review','Initial Call','Active Diligence','Deep Diligence'].includes(a.status));
  const overdueTasks=inReview.filter(a=>{const dd=wfMap[a.submission_id]?.due_date;return dd&&dd<today;});
  const noNextStep=inReview.filter(a=>!wfMap[a.submission_id]?.next_step);
  const noOwner=inReview.filter(a=>!wfMap[a.submission_id]?.owner);
  const staleApps=inReview.filter(a=>{const upd=wfMap[a.submission_id]?.updated_at||a.created_at;if(!upd)return false;return(now-new Date(upd))>14*864e5;});
  const slaBreached=state.trackerData.filter(t=>t.sla_breached), slaWarning=state.trackerData.filter(t=>!t.replied&&!t.sla_breached&&(t.days_until_sla<=5));
  const slaChip=t=>{if(t.replied)return'<span class="sla-days-chip sla-done">&#10003; Replied</span>';if(t.sla_breached)return'<span class="sla-days-chip sla-breach">&#9888; '+Math.abs(t.days_until_sla||0)+'d overdue</span>';if(t.days_until_sla<=5)return'<span class="sla-days-chip sla-warn">'+t.days_until_sla+'d left</span>';return'<span class="sla-days-chip sla-ok">'+t.days_until_sla+'d left</span>';};
  const indicMap={}; apps.forEach(a=>{if(!a.indication)return;a.indication.split(',').map(s=>s.trim()).filter(Boolean).forEach(ind=>{indicMap[ind]=(indicMap[ind]||0)+1;});});
  const topIndics=Object.entries(indicMap).sort((a,b)=>b[1]-a[1]), maxIndic=topIndics[0]?.[1]||1;
  const deviceMap={}; apps.forEach(a=>{if(!a.device_type)return;String(a.device_type).split(',').map(s=>s.trim()).filter(Boolean).forEach(dt=>{deviceMap[dt]=(deviceMap[dt]||0)+1;});});
  const topDevices=Object.entries(deviceMap).sort((a,b)=>b[1]-a[1]), maxDevice=topDevices[0]?.[1]||1;
  const recent=[...apps].sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0)).slice(0,5);
  const dotColor=s=>s==='Pass'?'var(--red)':['In Review','Initial Call'].includes(s)?'var(--cyan)':['Active Diligence','Deep Diligence'].includes(s)?'var(--may-green)':'var(--indigo)';
  const goToApp=id=>"switchView('review');setTimeout(()=>selectApp('"+id+"'),100)";
  const sh=(title,extra='')=>'<div class="home-section-head"><span class="home-section-title">'+title+'</span><div class="home-section-line"></div>'+extra+'</div>';

  const kpiHtml = '<div class="kpi-strip">'
    + '<div class="kpi-card clickable info" onclick="switchView(\'review\',\'all\',\'all\')"><div class="kpi-num">'+apps.length+'</div><div class="kpi-label">Total Applications</div></div>'
    + '<div class="kpi-card clickable info" onclick="switchView(\'review\',\'all\',\'Established Company\')"><div class="kpi-num">'+established.length+'</div><div class="kpi-label">Established Companies</div></div>'
    + '<div class="kpi-card clickable good" onclick="switchView(\'review\',\'all\',\'Early Idea\')"><div class="kpi-num">'+earlyIdea.length+'</div><div class="kpi-label">Early Ideas</div></div>'
    + '<div class="kpi-card clickable info" onclick="switchView(\'review\',\'New\')"><div class="kpi-num">'+newApps.length+'</div><div class="kpi-label">New</div></div>'
    + '<div class="kpi-card clickable good" onclick="switchView(\'review\',\'__diligence__\')"><div class="kpi-num" style="color:var(--may-green)">'+inDiligence.length+'</div><div class="kpi-label">In Diligence</div></div>'
    + '<div class="kpi-card clickable '+(passed.length?'alert':'dim')+'" onclick="switchView(\'review\',\'Pass\')"><div class="kpi-num" style="'+(passed.length?'color:var(--red)':'')+'">'+passed.length+'</div><div class="kpi-label">Passed</div></div>'
    + '</div>';

  const actionHtml = '<div class="action-grid">'
    + '<div class="action-card ac-alert clickable" onclick="switchView(\'review\')"><div class="ac-num" style="'+(noNextStep.length?'color:var(--red)':'')+'">'+noNextStep.length+'</div><div class="ac-label">No Next Step</div><div class="ac-sub">In-review, no task</div></div>'
    + '<div class="action-card ac-warn clickable" onclick="switchView(\'review\')"><div class="ac-num" style="'+(overdueTasks.length?'color:var(--red)':'')+'">'+overdueTasks.length+'</div><div class="ac-label">Overdue Tasks</div><div class="ac-sub">Past due date</div></div>'
    + '<div class="action-card ac-dim clickable" onclick="switchView(\'review\')"><div class="ac-num">'+noOwner.length+'</div><div class="ac-label">No Owner</div><div class="ac-sub">Unassigned</div></div>'
    + '<div class="action-card ac-good"><div class="ac-num" style="color:var(--may-green)">'+inDiligence.length+'</div><div class="ac-label">In Diligence</div><div class="ac-sub">All diligence stages</div></div>'
    + '<div class="action-card ac-warn"><div class="ac-num" style="'+(staleApps.length?'color:var(--yellow)':'')+'">'+staleApps.length+'</div><div class="ac-label">Stale</div><div class="ac-sub">No update 14+ days</div></div>'
    + '</div>';

  // Build tracker list
  const trackerMap = {};
  state.trackerData.forEach(t => { trackerMap[t.submission_id] = t; });

  const unrepliedApps = apps.filter(a => { const t=trackerMap[a.submission_id]; return !t||!t.replied; });
  const repliedApps   = apps.filter(a => trackerMap[a.submission_id]?.replied);
  let trackerApps = [...unrepliedApps, ...repliedApps];

  // Column filters (Type / Status)
  const typeOptions   = [...new Set(apps.map(a => a.application_type).filter(Boolean))].sort();
  const statusOptions = [...new Set(apps.map(a => a.status).filter(Boolean))].sort();
  const fType   = window._trackerFilter.type   || 'all';
  const fStatus = window._trackerFilter.status || 'all';
  if (fType   !== 'all') trackerApps = trackerApps.filter(a => (a.application_type||'') === fType);
  if (fStatus !== 'all') trackerApps = trackerApps.filter(a => (a.status||'')           === fStatus);

  // Column sort
  const { col: sCol, dir: sDir } = window._trackerSort;
  if (sCol) {
    const slaOrder = t => t.sla_breached ? -999 : -(t.days_until_sla ?? 999);
    trackerApps.sort((a, b) => {
      const ta = trackerMap[a.submission_id] || {}, tb = trackerMap[b.submission_id] || {};
      let av, bv;
      if      (sCol==='name')    { av=(a.company_name||a.founder_name||'').toLowerCase(); bv=(b.company_name||b.founder_name||'').toLowerCase(); }
      else if (sCol==='type')    { av=(a.application_type||'').toLowerCase(); bv=(b.application_type||'').toLowerCase(); }
      else if (sCol==='date')    { av=new Date(ta.submitted_at||a.created_at||0); bv=new Date(tb.submitted_at||b.created_at||0); }
      else if (sCol==='sla')     { av=slaOrder(ta); bv=slaOrder(tb); }
      else if (sCol==='replied') { av=ta.replied?1:0; bv=tb.replied?1:0; }
      else if (sCol==='score')   { av=getTotal(a); bv=getTotal(b); }
      else if (sCol==='status')  { av=(a.status||'').toLowerCase(); bv=(b.status||'').toLowerCase(); }
      if (av < bv) return sDir==='asc' ? -1 : 1;
      if (av > bv) return sDir==='asc' ?  1 : -1;
      return 0;
    });
  }

  // Sortable header helper
  const si  = col => sCol===col ? '<span style="font-size:10px;margin-left:3px">'+(sDir==='asc'?'▲':'▼')+'</span>' : '<span style="opacity:0.3;font-size:10px;margin-left:3px">⇅</span>';
  const th  = (col, label) => '<th style="cursor:pointer;user-select:none;white-space:nowrap" onclick="_setTrackerSort(\''+col+'\')">'+label+si(col)+'</th>';
  const thF = (col, label, options, current) => {
    const opts = ['<option value="all">All</option>']
      .concat(options.map(o => '<option value="'+esc(o)+'"'+(current===o?' selected':'')+'>'+esc(o)+'</option>'))
      .join('');
    const active = current && current !== 'all';
    return '<th style="white-space:nowrap">'
      +'<span style="cursor:pointer;user-select:none" onclick="_setTrackerSort(\''+col+'\')">'+label+si(col)+'</span>'
      +' <select class="th-filter'+(active?' th-filter-active':'')+'" onchange="_setTrackerFilter(\''+col+'\',this.value)" onclick="event.stopPropagation()" title="Filter by '+label+'">'+opts+'</select>'
      +'</th>';
  };

  const trackerRows = trackerApps.map(app => {
    const t = trackerMap[app.submission_id] || {};
    const name = app.company_name || app.founder_name || app.submission_id;
    const dateStr = (t.submitted_at || app.created_at)
      ? new Date(t.submitted_at || app.created_at).toLocaleDateString('en-US',{month:'short',day:'numeric'})
      : '—';
    const type = app.application_type || '';
    const typeBadge = type==='Established Company'
      ? '<span class="pathway-type-badge badge-established" style="font-size:14px">Company</span>'
      : type==='Early Idea'
      ? '<span class="pathway-type-badge badge-early" style="font-size:14px">Idea</span>' : '';
    const chip = t.replied
      ? '<span class="sla-days-chip sla-done">&#10003; Replied</span>'
      : t.sla_breached
      ? '<span class="sla-days-chip sla-breach">&#9888; '+Math.abs(t.days_until_sla||0)+'d overdue</span>'
      : t.days_until_sla != null && t.days_until_sla <= 5
      ? '<span class="sla-days-chip sla-warn">'+t.days_until_sla+'d left</span>'
      : t.days_until_sla != null
      ? '<span class="sla-days-chip sla-ok">'+t.days_until_sla+'d left</span>'
      : '<span class="sla-days-chip sla-ok">Pending</span>';
    const replied = !!t.replied;
    const score = getTotal(app);
    return '<tr class="'+(t.sla_breached?'sla-breached':'')+'">'
      +'<td style="font-weight:600;cursor:pointer" onclick="'+goToApp(app.submission_id)+'">'+esc(name)+'</td>'
      +'<td>'+typeBadge+'</td>'
      +'<td style="color:var(--text-dim)">'+dateStr+'</td>'
      +'<td>'+chip+'</td>'
      +'<td><button class="reply-toggle" onclick="toggleReplied(\''+app.submission_id+'\','+(!replied)+')"><div class="toggle-box '+(replied?'on':'')+'\"></div><span>'+(replied?'Yes':'No')+'</span></button></td>'
      +'<td style="text-align:center;font-weight:600;white-space:nowrap">'+(score>0?'<span style="color:var(--indigo)">'+score+'</span><span style="color:var(--text-dim);font-weight:400">/24</span>':'<span style="color:var(--text-dim)">—</span>')+'</td>'
      +'<td><span class="status-tag '+statusClass(app.status)+'">'+esc(app.status||'—')+'</span></td>'
      +'<td><textarea class="notes-input" rows="1" placeholder="Add note..." onblur="saveTrackerNote(\''+app.submission_id+'\',this.value)">'+esc(t.notes||'')+'</textarea></td>'
      +'</tr>';
  }).join('') || '<tr><td colspan="8" style="color:var(--text-dim);text-align:center;padding:24px">'+((fType!=='all'||fStatus!=='all')?'No submissions match the current filters':'No submissions yet')+'</td></tr>';

  const recentHtml = recent.map(app=>{
    const dateStr=app.created_at?new Date(app.created_at).toLocaleDateString('en-US',{month:'short',day:'numeric'}):'';
    const typeBadge=app.application_type==='Established Company'?'<span class="pathway-type-badge badge-established" style="font-size:14px">Company</span>':'<span class="pathway-type-badge badge-early" style="font-size:14px">Idea</span>';
    return '<div class="recent-item" onclick="'+goToApp(app.submission_id)+'">'
      +'<div class="recent-dot" style="background:'+dotColor(app.status)+'"></div>'
      +'<div class="recent-company">'+esc(app.company_name||app.founder_name||'(unnamed)')+'</div>'
      +'<div class="recent-indication">'+esc(app.indication||'—')+'</div>'
      +'<div class="recent-meta">'+typeBadge+'<span class="status-tag '+statusClass(app.status)+'">'+esc(app.status)+'</span><span class="recent-date">'+dateStr+'</span></div>'
      +'</div>';
  }).join('') || '<div style="padding:24px;text-align:center;color:var(--text-dim)">No submissions yet</div>';

  const indicHtml = topIndics.length
    ? topIndics.map(([ind,cnt])=>'<div class="indic-bar-row"><div class="indic-bar-label">'+esc(ind)+'</div><div class="indic-bar-track"><div class="indic-bar-fill" style="width:'+Math.round((cnt/maxIndic)*100)+'%"></div></div><div class="indic-bar-count">'+cnt+'</div></div>').join('')
    : '<div style="color:var(--text-dim);font-size:14px;text-align:center;padding:16px">No data</div>';

  const deviceHtml = topDevices.length
    ? topDevices.map(([dt,cnt])=>'<div class="indic-bar-row"><div class="indic-bar-label">'+esc(dt)+'</div><div class="indic-bar-track"><div class="indic-bar-fill" style="width:'+Math.round((cnt/maxDevice)*100)+'%"></div></div><div class="indic-bar-count">'+cnt+'</div></div>').join('')
    : '<div style="color:var(--text-dim);font-size:14px;text-align:center;padding:16px">No data</div>';

  document.getElementById('homeContent').innerHTML = kpiHtml
    + '<div class="home-two-col">'
    +   '<div>'
    +     sh('Submissions', '')
    +     '<div class="sla-table-wrap" style="margin-bottom:24px"><table class="sla-table"><thead><tr>'
    +       th('name','Company / Idea')
    +       thF('type','Type', typeOptions, fType)
    +       th('date','Submitted')
    +       th('sla','Reply Status')
    +       th('replied','Replied')
    +       th('score','Score')
    +       thF('status','Status', statusOptions, fStatus)
    +       '<th>Notes</th>'
    +     '</tr></thead><tbody>'+trackerRows+'</tbody></table></div>'
    +     sh('Recent Submissions')
    +     '<div class="recent-list">'+recentHtml+'</div>'
    +   '</div>'
    +   '<div>'
    +     sh('Indication Breakdown')
    +     '<div class="indic-bar-list" style="margin-bottom:24px">'+indicHtml+'</div>'
    +     sh('Device Type Breakdown')
    +     '<div class="indic-bar-list" style="margin-bottom:24px">'+deviceHtml+'</div>'
    +   '</div>'
    + '</div>';
}