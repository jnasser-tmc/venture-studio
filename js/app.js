// =============================================================
// app.js — Boot + view switching
// =============================================================

function switchView(view, filter) {
  state.currentView = view;

  document.getElementById('viewHome').classList.toggle('active', view==='home');
  document.getElementById('viewReview').classList.toggle('active', view==='review');
  document.getElementById('viewMeeting').classList.toggle('active', view==='meeting'); // FIX: was missing

  document.getElementById('navHome').classList.toggle('active', view==='home');
  document.getElementById('navReview').classList.toggle('active', view==='review');
  document.getElementById('navMeeting').classList.toggle('active', view==='meeting'); // FIX: was missing

  // FIX: toggle meeting footer visibility
  const mtgFooter = document.getElementById('mtg-footer');
  if (mtgFooter) mtgFooter.classList.toggle('visible', view==='meeting');

  if (view==='home') renderHomeDashboard();

  if (view==='review' && filter) {
    state.activeFilter = filter;
    document.querySelectorAll('.filter-pill').forEach(p=>{
      p.classList.toggle('active', p.textContent.trim()===filter||(filter==='all'&&p.textContent.trim()==='All'));
    });
    renderQueue();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadConfig();
  setTimeout(async () => {
    if (state.config.supabaseUrl && state.config.supabaseKey) {
      const c = connectSupabase();
      if (c) await fetchApplications();
      else showNoConnection();
    } else {
      showNoConnection();
    }
    renderHomeDashboard();
  }, 0);
});