// =============================================================
// auth.js — Login gate, session persistence, user identity, view tracking
// =============================================================

// ── Show / hide screens ──────────────────────────────────────
function showLoginScreen() {
  document.getElementById('loginScreen').style.display = 'flex';
  document.getElementById('appRoot').style.display     = 'none';
}

function hideLoginScreen() {
  document.getElementById('loginScreen').style.display = 'none';
  document.getElementById('appRoot').style.display     = '';
}

// ── Boot sequence (called after config + clients are ready) ──
async function initAuth() {
  if (!state.authClient) {
    // No config yet — show login with a "setup required" hint
    showLoginScreen();
    document.getElementById('loginSetupHint').style.display = 'block';
    return;
  }

  // Check for an existing session
  try {
    const { data: { session } } = await state.authClient.auth.getSession();
    if (session?.user) {
      state.currentUser = session.user;
      onAuthSuccess();
      return;
    }
  } catch(e) { /* no session */ }

  showLoginScreen();
}

// ── Login form handler ───────────────────────────────────────
async function handleLogin() {
  const email    = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errEl    = document.getElementById('loginError');
  const btn      = document.getElementById('loginBtn');

  errEl.textContent = '';

  if (!state.authClient) {
    errEl.textContent = 'App not configured — click ⚙ Configure in the top-right first.';
    return;
  }
  if (!email || !password) {
    errEl.textContent = 'Please enter your email and password.';
    return;
  }

  btn.disabled    = true;
  btn.textContent = 'Signing in…';

  try {
    const { data, error } = await state.authClient.auth.signInWithPassword({ email, password });
    if (error) throw error;
    state.currentUser = data.user;
    onAuthSuccess();
  } catch(e) {
    errEl.textContent = e.message === 'Invalid login credentials'
      ? 'Incorrect email or password.'
      : (e.message || 'Sign-in failed — please try again.');
    btn.disabled    = false;
    btn.textContent = 'Sign In';
  }
}

// Allow Enter key to submit
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('loginPassword')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') handleLogin();
  });
  document.getElementById('loginEmail')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('loginPassword')?.focus();
  });
});

// ── Post-login ───────────────────────────────────────────────
function onAuthSuccess() {
  renderHeaderUser();
  hideLoginScreen();
  bootApp();           // defined in app.js — fetches data and renders
}

// ── Header user chip ─────────────────────────────────────────
function renderHeaderUser() {
  const user = state.currentUser;
  if (!user) return;

  const meta     = user.user_metadata || {};
  const name     = meta.full_name || meta.name || user.email || '';
  const initials = nameToInitials(name);
  const display  = name.includes('@') ? name.split('@')[0] : name; // show "john" not "john@company.com"

  const el = document.getElementById('headerUser');
  if (!el) return;
  el.innerHTML = `
    <div class="header-user-avatar" title="${esc(name)}">${esc(initials)}</div>
    <span class="header-user-name">${esc(display)}</span>
    <button class="header-logout-btn" onclick="handleLogout()" title="Sign out">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
        <polyline points="16 17 21 12 16 7"/>
        <line x1="21" y1="12" x2="9" y2="12"/>
      </svg>
    </button>
  `;
  el.style.display = 'flex';
}

function nameToInitials(name) {
  if (!name) return '?';
  const clean = name.includes('@') ? name.split('@')[0] : name;
  const parts = clean.trim().split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return clean.substring(0, 2).toUpperCase();
}

// ── Logout ───────────────────────────────────────────────────
async function handleLogout() {
  try { if (state.authClient) await state.authClient.auth.signOut(); } catch(e) {}
  state.currentUser  = null;
  state.allApps      = [];
  state.activeId     = null;
  state.workflowCache = {};

  const el = document.getElementById('headerUser');
  if (el) { el.innerHTML = ''; el.style.display = 'none'; }

  showLoginScreen();
  // Reset the login form
  const emailEl = document.getElementById('loginEmail');
  const passEl  = document.getElementById('loginPassword');
  const errEl   = document.getElementById('loginError');
  const btn     = document.getElementById('loginBtn');
  if (emailEl) emailEl.value = '';
  if (passEl)  passEl.value  = '';
  if (errEl)   errEl.textContent = '';
  if (btn)     { btn.disabled = false; btn.textContent = 'Sign In'; }
}

// ── View tracking ────────────────────────────────────────────
// Upserts a row in member_views so we can see who's looked at what.
// Table: member_views (user_id uuid, submission_id text, viewed_at timestamptz, PRIMARY KEY (user_id, submission_id))
async function trackView(submissionId) {
  if (!state.currentUser || !state.sbClient || !submissionId) return;
  try {
    await state.sbClient
      .from('member_views')
      .upsert({
        user_id:       state.currentUser.id,
        user_email:    state.currentUser.email,
        submission_id: submissionId,
        viewed_at:     new Date().toISOString(),
      }, { onConflict: 'user_id,submission_id' });
  } catch(e) {
    // Non-critical — swallow silently
    console.warn('[trackView]', e.message);
  }
}

// Small esc helper (mirrors the one in utils.js, safe to duplicate)
function esc(str) {
  return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}