// =============================================================
// state.js — Central state object + constants
// Credentials are seeded from APP_CONFIG (config.js), which is gitignored.
// =============================================================

const _cfg = (typeof APP_CONFIG !== 'undefined') ? APP_CONFIG : {};

const state = {
  // ── Auth ───────────────────────────────────────────────────
  currentUser:  null,
  authClient:   null,

  // ── Config ─────────────────────────────────────────────────
  config: {
    supabaseUrl:  _cfg.supabaseUrl  || '',
    supabaseKey:  _cfg.supabaseKey  || '',
    anonKey:      _cfg.anonKey      || '',
    logoUrl:      _cfg.logoUrl      || '',
  },

  // ── Data ───────────────────────────────────────────────────
  sbClient:       null,
  allApps:        [],
  filteredApps:   [],
  activeFilter:   'all',
  activeTypeFilter: 'all',
  activeId:       null,
  activeTab:      'summary',
  radarChart:     null,
  workflowCache:  {},
  trackerData:    [],
  allWorkflows:   [],
  agendaSet:      new Set(),
  selectedOwners: [],
  currentView:    'home',
  meeting: { idx: -1, tab: 0, apps: [], landscapeCache: {} },

  // ── Votes: { submission_id: 'pass' | 'initial_call' } ──────
  votes: {},
};

const RUBRIC_DIMS = [
  { key: 'fit',            label: 'Fit',            col: 'fit_for_accelerator_score',  rationale: 'fit_rationale',            rationaleShort: 'fit_rationale_short',            subs: [] },
  { key: 'tam',            label: 'TAM',            col: 'future_tam_score',           rationale: 'tam_rationale',            rationaleShort: 'tam_rationale_short',            subs: [{k:'tam_value_estimate',    l:'Est. Market'}] },
  { key: 'time_horizon',   label: 'Time Horizon',   col: 'time_horizon_score',         rationale: 'time_horizon_rationale',   rationaleShort: 'time_horizon_rationale_short',   subs: [{k:'time_horizon_estimate', l:'Est. Years'}] },
  { key: 'team',           label: 'Team',           col: 'team_score',                 rationale: 'team_rationale',           rationaleShort: 'team_rationale_short',           subs: [{k:'team_technical',l:'Technical'},{k:'team_experience',l:'Experience'}] },
  { key: 'data',           label: 'Data',           col: 'data_score',                 rationale: 'data_rationale',           rationaleShort: 'data_rationale_short',           subs: [{k:'data_strength',l:'Strength'},{k:'data_path',l:'Path Forward'}] },
  { key: 'differentiator', label: 'Differentiator', col: 'differentiator_score',       rationale: 'differentiator_rationale', rationaleShort: 'differentiator_rationale_short', subs: [{k:'differentiator_approach',l:'Approach'},{k:'differentiator_tech',l:'Tech'}] },
];

const STATUS_COLORS = {
  'New':              'var(--text)',
  'In Review':        'var(--sapphire)',
  'Initial Call':     'var(--cyan)',
  'Active Diligence': 'var(--may-green)',
  'Deep Diligence':   'var(--may-green)',
  'Selected':         'var(--may-green)',
  'Pass':             'var(--red)',
};

const TEAM_MEMBERS = ['ER','GG','KJ','JS','JN','MN'];
const STORAGE_KEY  = 'exthymic_config';