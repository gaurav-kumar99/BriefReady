export const STATUS = {
  CONFIRMED: 'Confirmed',
  UNCLEAR: 'Unclear',
  MISSING: 'Missing',
};

export const MAX_REQUEST_LENGTH = 5000;
export const STORAGE_KEY = 'briefready_state_v1';
export const THEME_STORAGE_KEY = 'briefready_theme_v1';

export const SAMPLE_REQUESTS = [
  {
    label: 'Bakery website (vague)',
    text: 'We need a simple site for our bakery with a menu and contact page. I will send photos. Need it before Diwali.',
  },
  {
    label: 'Mobile app (missing deadline)',
    text: 'Build a modern fitness app with workout tracking and login. We want it ASAP and looking premium.',
  },
  {
    label: 'Logo redesign (messy)',
    text: "Need a fresh logo redesign for our cafe, clean and timeless vibe. We'll need files for Instagram and menus soon.",
  },
];

export const SAMPLE_REPLIES = [
  {
    keywords: ['bakery'],
    label: 'Try sample reply (bakery)',
    text: "We need it live by 20 October. I'll send the menu prices and photos tonight. Also, please add online payment checkout for cake orders, and we're done once it works on phones and desktop.",
  },
  {
    keywords: ['fitness', 'mobile app'],
    label: 'Try sample reply (fitness app)',
    text: "Target launch is 15 November. Keep login with Google only, and add a weekly streak badge. We'll provide all workout labels. Let's skip iOS for now and build Android only.",
  },
  {
    keywords: ['logo', 'cafe'],
    label: 'Try sample reply (logo)',
    text: 'Deadline is 5 September. Keep the colors dark green and cream instead of minimal black. I need PNG, SVG, and print-ready PDF files. Done when we approve one final option with 2 revisions.',
  },
];

export const DEFAULT_SAMPLE_REPLY = {
  label: 'Try sample reply',
  text: "We need this completed by 20 October. I will send the final text and images by Friday. Please also include a mobile-friendly view. We'll consider it done once everything is live and tested.",
};

export const LABEL_STYLES = {
  [STATUS.CONFIRMED]:
    'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
  [STATUS.UNCLEAR]:
    'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
  [STATUS.MISSING]:
    'bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70',
};

export const PRIORITY_LABELS = {
  1: 'Priority 1 (High)',
  2: 'Priority 2 (Medium)',
  3: 'Priority 3 (Low)',
};

export const PRIORITY_STYLES = {
  1: 'bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
  2: 'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  3: 'bg-[#F5F1C1] text-[#713600] border border-[#38240D]/15 dark:bg-[#472E12] dark:text-[#FDFBD4]/85 dark:border-[#FDFBD4]/15',
};

export const CORE_BRIEF_FIELDS = [
  { category: 'Deliverable', aliases: ['deliverable', 'deliverables', 'final output', 'end product'] },
  { category: 'Pages or items', aliases: ['pages or items', 'pages', 'screens', 'sections', 'items', 'views', 'sitemap'] },
  { category: 'Features', aliases: ['features', 'feature', 'functionality', 'capabilities', 'scope'] },
  { category: 'Content provider', aliases: ['content provider', 'content', 'copy', 'copywriting', 'assets', 'images'] },
  { category: 'Deadline', aliases: ['deadline', 'timeline', 'due date', 'launch date', 'schedule', 'timeframe'] },
  { category: 'Definition of done', aliases: ['definition of done', 'acceptance criteria', 'success criteria', 'sign-off', 'sign off', 'completion'] },
];

export const SCOPE_KEYWORDS = [
  'deliverable', 'pages', 'items', 'screens', 'sections', 'feature',
  'functionality', 'scope', 'integration', 'platform', 'definition of done',
  'acceptance', 'goal', 'workflow', 'auth', 'payment',
];

export const DATE_EFFORT_KEYWORDS = [
  'deadline', 'timeline', 'due date', 'launch date', 'schedule', 'timeframe',
  'budget', 'effort', 'cost', 'price', 'hours', 'content provider', 'asset',
];

export const RIGHT_TABS = [
  { id: 'all', label: 'All' },
  { id: 'points', label: 'Points' },
  { id: 'checklist', label: 'Checklist' },
  { id: 'brief', label: 'Brief' },
  { id: 'questions', label: 'Questions' },
];
