// =============================================================
// utils.js — Shared helpers
// =============================================================


function formatMoney(d, n) {
  const t = (Number(d)||0)+(Number(n)||0); if (!t) return null;
  if (t>=1e6) return `$${(t/1e6).toFixed(1)}M`; if (t>=1e3) return `$${(t/1e3).toFixed(0)}K`; return `$${t}`;
}


function formatMoneyRaw(n) {
  if (!n) return null;
  if (n>=1e6) return `$${(n/1e6).toFixed(2)}M`; if (n>=1e3) return `$${(n/1e3).toFixed(0)}K`; return `$${n}`;
}


function confidenceLabel(v) {
  if (v==null) return null; if (v>=0.7) return 'High'; if (v>=0.4) return 'Medium'; return 'Low';
}


function getTotal(app) {
  if (!app.scores) return 0;
  if (app.scores.total) return app.scores.total;
  return RUBRIC_DIMS.reduce((s,d)=>s+(app.scores[d.key]||0),0);
}


function statusClass(s) {
  if (!s||s==='New') return 'status-new'; if (s==='In Review') return 'status-review'; if (s==='Pass') return 'status-pass'; return 'status-new';
}


function confClass(c) {
  if (!c) return ''; const l=c.toLowerCase();
  if (l==='high') return 'conf-high'; if (l==='medium') return 'conf-medium'; if (l==='low') return 'conf-low'; return '';
}


// Returns CSS class for rubric score color (used in AI Review tab cards)
function mtgScoreColorClass(score) {
  if (score >= 4) return 'mtg-s4c';
  if (score >= 3) return 'mtg-s3c';
  if (score >= 2) return 'mtg-s2c';
  if (score >= 1) return 'mtg-s1c';
  return '';
}


function esc(str) {
  if (typeof str!=='string') return str||'';
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;');
}


function showToast(msg, isError=false) {
  const t=document.getElementById('toast'); if (!t) return;
  t.textContent=msg; t.className='toast'+(isError?' error':''); t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'),3500);
}