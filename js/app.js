// =============================================================
// app.js — Boot, view switching
// Depends on: state.js, utils.js, data.js, review.js,
//             workflow.js, dashboard.js, meeting.js
// =============================================================


function switchView(view, filter) {
  state.currentView = view;
  document.getElementById('viewHome').classList.toggle('active', view==='home');
  document.getElementById('viewReview').classList.toggle('active', view==='review');
  document.getElementById('viewMeeting').classList.toggle('active', view==='meeting');
  document.getElementById('navHome').classList.toggle('active', view==='home');
  document.getElementById('navReview').classList.toggle('active', view==='review');
  document.getElementById('navMeeting').classList.toggle('active', view==='meeting');
  const f = document.getElementById('mtg-footer');
  if (f) f.classList.toggle('visible', view==='meeting');
  if (view==='home') renderHomeDashboard();
  if (view==='review' && filter) {
    state.activeFilter = filter;
    document.querySelectorAll('.filter-pill').forEach(p=>{p.classList.toggle('active',p.textContent.trim()===filter||(filter==='all'&&p.textContent.trim()==='All'));});
    renderQueue();
  }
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

document.addEventListener('DOMContentLoaded',()=>{
  loadConfig();
  setTimeout(async()=>{
    if(state.config.supabaseUrl&&state.config.supabaseKey){const c=connectSupabase();if(c)await fetchApplications();else showNoConnection();}
    else showNoConnection();
    renderHomeDashboard();
  },0);
});
