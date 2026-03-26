// =============================================================
// app.js — Boot + view switching
// =============================================================

function switchView(view, filter) {
  state.currentView = view;

  document.getElementById('viewHome').classList.toggle('active',    view==='home');
  document.getElementById('viewReview').classList.toggle('active',  view==='review');
  document.getElementById('viewMeeting').classList.toggle('active', view==='meeting');

  document.getElementById('navHome').classList.toggle('active',    view==='home');
  document.getElementById('navReview').classList.toggle('active',  view==='review');
  document.getElementById('navMeeting').classList.toggle('active', view==='meeting');

  const mtgFooter = document.getElementById('mtg-footer');
  if (mtgFooter) mtgFooter.classList.toggle('visible', view==='meeting');

  if (view==='home') renderHomeDashboard();

  if (view==='review' && filter) {
    state.activeFilter = filter;
    document.querySelectorAll('.filter-pill').forEach(p => {
      p.classList.toggle('active', p.textContent.trim()===filter || (filter==='all' && p.textContent.trim()==='All'));
    });
    renderQueue();
  }
}

// ── bootApp: runs AFTER successful auth ──────────────────────
async function bootApp() {
  if (state.config.supabaseUrl && state.config.supabaseKey) {
    const connected = connectSupabase();
    if (connected) await fetchApplications();
    else showNoConnection();
  } else {
    showNoConnection();
  }
  renderHomeDashboard();
}

// ── DOMContentLoaded: load config → create clients → check auth
document.addEventListener('DOMContentLoaded', () => {
  loadConfig();
  setTimeout(async () => {
    // Create clients if credentials are already configured
    if (state.config.supabaseUrl && state.config.supabaseKey) {
      connectSupabase();
    }
    // Always run auth check — shows login screen or boots app
    await initAuth();
  }, 0);
});