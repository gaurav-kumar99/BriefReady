import { useEffect, useRef, useState } from 'react';

const MAX_REQUEST_LENGTH = 5000;
const STORAGE_KEY = 'briefready_state_v1';
const THEME_STORAGE_KEY = 'briefready_theme_v1';

const SAMPLE_REQUESTS = [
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

const LABEL_STYLES = {
  Confirmed:
    'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
  Unclear:
    'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
  Missing:
    'bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70',
};

const PRIORITY_LABELS = {
  1: 'Priority 1 (High)',
  2: 'Priority 2 (Medium)',
  3: 'Priority 3 (Low)',
};

const PRIORITY_STYLES = {
  1: 'bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
  2: 'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  3: 'bg-[#ebe6dc] text-[#4f5053] border border-[#e4ded2] dark:bg-[#23272e] dark:text-[#c8c4bc] dark:border-[#2b2f36]',
};

const CORE_BRIEF_FIELDS = [
  { category: 'Deliverable', aliases: ['deliverable', 'deliverables', 'final output', 'end product'] },
  { category: 'Pages or items', aliases: ['pages or items', 'pages', 'screens', 'sections', 'items', 'views', 'sitemap'] },
  { category: 'Features', aliases: ['features', 'feature', 'functionality', 'capabilities', 'scope'] },
  { category: 'Content provider', aliases: ['content provider', 'content', 'copy', 'copywriting', 'assets', 'images'] },
  { category: 'Deadline', aliases: ['deadline', 'timeline', 'due date', 'launch date', 'schedule', 'timeframe'] },
  { category: 'Definition of done', aliases: ['definition of done', 'acceptance criteria', 'success criteria', 'sign-off', 'sign off', 'completion'] },
];

const SCOPE_KEYWORDS = [
  'deliverable', 'pages', 'items', 'screens', 'sections', 'feature',
  'functionality', 'scope', 'integration', 'platform', 'definition of done',
  'acceptance', 'goal', 'workflow', 'auth', 'payment',
];

const DATE_EFFORT_KEYWORDS = [
  'deadline', 'timeline', 'due date', 'launch date', 'schedule', 'timeframe',
  'budget', 'effort', 'cost', 'price', 'hours', 'content provider', 'asset',
];

const RIGHT_TABS = [
  { id: 'all', label: 'All' },
  { id: 'points', label: 'Points' },
  { id: 'checklist', label: 'Checklist' },
  { id: 'brief', label: 'Brief' },
  { id: 'questions', label: 'Questions' },
];

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderHighlightedRequest(text, quote) {
  if (!quote) return text;
  const tokens = quote.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return text;

  const pattern = new RegExp(`(${tokens.map(escapeRegExp).join('\\s+')})`, 'i');
  const match = text.match(pattern);
  if (!match || match.index === undefined) return text;

  const start = match.index;
  const end = start + match[0].length;
  return (
    <>
      {text.slice(0, start)}
      <mark className="rounded bg-[#ff5a36]/20 px-1 py-0.5 font-medium text-[#14161a] ring-1 ring-[#ff5a36]/50 dark:bg-[#ff5a36]/30 dark:text-[#f2eee6]">
        {text.slice(start, end)}
      </mark>
      {text.slice(end)}
    </>
  );
}

function buildInitialBriefLines(points) {
  const confirmed = points.filter((p) => p.label === 'Confirmed');
  const lines = confirmed.map((p, idx) => ({
    id: `brief-${idx}-${Date.now()}`,
    category: p.category,
    text: p.text,
    edited: false,
  }));

  const isCoveredByConfirmed = (aliases) =>
    confirmed.some((p) => {
      const haystack = `${p.category} ${p.text}`.toLowerCase();
      return aliases.some((alias) => haystack.includes(alias));
    });

  for (const field of CORE_BRIEF_FIELDS) {
    if (!isCoveredByConfirmed(field.aliases)) {
      lines.push({
        id: `brief-core-${field.category}-${Date.now()}`,
        category: field.category,
        text: 'To be confirmed',
        edited: false,
      });
    }
  }

  const existingCategories = new Set(lines.map((l) => l.category.toLowerCase()));
  for (const p of points) {
    if (p.label !== 'Confirmed' && !existingCategories.has(p.category.toLowerCase())) {
      existingCategories.add(p.category.toLowerCase());
      lines.push({
        id: `brief-other-${p.category}-${Date.now()}`,
        category: p.category,
        text: 'To be confirmed',
        edited: false,
      });
    }
  }

  return lines;
}

function syncBriefLineForConfirmed(prevLines, category, text) {
  const lowerCat = category.toLowerCase();
  const idx = prevLines.findIndex(
    (l) => l.category.toLowerCase() === lowerCat || l.category.toLowerCase().includes(lowerCat)
  );
  if (idx !== -1) {
    return prevLines.map((line, i) =>
      i === idx ? { ...line, text, edited: true } : line
    );
  }
  return [
    ...prevLines,
    {
      id: `brief-reply-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category,
      text,
      edited: true,
    },
  ];
}

function classifyQuestionTier(point) {
  const haystack = `${point.category} ${point.text} ${point.question}`.toLowerCase();

  if (SCOPE_KEYWORDS.some((kw) => haystack.includes(kw))) {
    return {
      tier: 1,
      tierLabel: 'Changes what will be built',
      reason: 'Changes what will be built — defines core scope before work starts.',
    };
  }

  if (DATE_EFFORT_KEYWORDS.some((kw) => haystack.includes(kw))) {
    return {
      tier: 2,
      tierLabel: 'Date and effort',
      reason: 'Affects date and effort — determines schedule, ownership, or workload.',
    };
  }

  return {
    tier: 3,
    tierLabel: 'Look and details',
    reason: 'Clarifies look and details — refines visual or secondary details.',
  };
}

function getRankedQuestions(points) {
  return points
    .map((point, index) => ({ point, index }))
    .filter(({ point }) => point.label === 'Unclear' || point.label === 'Missing')
    .map(({ point, index }) => ({
      ...point,
      pointIndex: index,
      ...classifyQuestionTier(point),
    }))
    .sort((a, b) => a.tier - b.tier || a.priority - b.priority);
}

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

function loadSavedTheme() {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return stored === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export default function App() {
  const [saved] = useState(() => loadSavedState());
  const [theme, setTheme] = useState(() => loadSavedTheme());

  const [requestText, setRequestText] = useState(saved?.requestText || '');
  const [analyzedRequest, setAnalyzedRequest] = useState(saved?.analyzedRequest || '');
  const [points, setPoints] = useState(Array.isArray(saved?.points) ? saved.points : []);
  const [selectedPointIndex, setSelectedPointIndex] = useState(null);
  const [briefLines, setBriefLines] = useState(Array.isArray(saved?.briefLines) ? saved.briefLines : []);
  const [checkedDeliverables, setCheckedDeliverables] = useState(
    saved?.checkedDeliverables && typeof saved.checkedDeliverables === 'object'
      ? saved.checkedDeliverables
      : {}
  );
  const [questionDrafts, setQuestionDrafts] = useState(
    saved?.questionDrafts && typeof saved.questionDrafts === 'object'
      ? saved.questionDrafts
      : {}
  );
  const [usedModel, setUsedModel] = useState(saved?.usedModel || '');

  // Client Reply state
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState(saved?.replyText || '');
  const [replyAnalysis, setReplyAnalysis] = useState(
    saved?.replyAnalysis && typeof saved.replyAnalysis === 'object'
      ? saved.replyAnalysis
      : null
  );
  const [replyHistory, setReplyHistory] = useState(
    Array.isArray(saved?.replyHistory) ? saved.replyHistory : []
  );
  const [replyLoading, setReplyLoading] = useState(false);
  const [replyError, setReplyError] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedTarget, setCopiedTarget] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  const quoteViewerRef = useRef(null);

  function handleSelectPoint(index) {
    const nextIndex = selectedPointIndex === index ? null : index;
    setSelectedPointIndex(nextIndex);
    if (nextIndex !== null) {
      requestAnimationFrame(() => {
        quoteViewerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
  }

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          requestText,
          analyzedRequest,
          points,
          briefLines,
          checkedDeliverables,
          questionDrafts,
          usedModel,
          replyText,
          replyAnalysis,
          replyHistory,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    requestText,
    analyzedRequest,
    points,
    briefLines,
    checkedDeliverables,
    questionDrafts,
    usedModel,
    replyText,
    replyAnalysis,
    replyHistory,
  ]);

  async function handleAnalyze(e) {
    e.preventDefault();
    const trimmed = requestText.trim();

    if (!trimmed) {
      setError('Please enter a client project request before analyzing.');
      return;
    }

    if (trimmed.length > MAX_REQUEST_LENGTH) {
      setError(`Project request exceeds the ${MAX_REQUEST_LENGTH}-character limit.`);
      return;
    }

    setLoading(true);
    setError('');
    setSelectedPointIndex(null);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request: trimmed }),
      });

      let data = {};
      try {
        data = await res.json();
      } catch {
        throw new Error(`Server returned an invalid response (${res.status}).`);
      }

      if (!res.ok) {
        throw new Error(data.error || `Request failed with status ${res.status}.`);
      }

      const nextPoints = Array.isArray(data.points) ? data.points : [];
      setAnalyzedRequest(trimmed);
      setPoints(nextPoints);
      setBriefLines(buildInitialBriefLines(nextPoints));
      setCheckedDeliverables({});
      setQuestionDrafts({});
      setReplyAnalysis(null);
      setReplyError('');
      setUsedModel(data.model || '');
    } catch (err) {
      setError(err.message || 'Unable to reach the analysis service. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleAnalyzeReply(e) {
    e.preventDefault();
    const trimmedReply = replyText.trim();

    if (!trimmedReply) {
      setReplyError('Please paste the client reply before analyzing.');
      return;
    }

    if (trimmedReply.length > MAX_REQUEST_LENGTH) {
      setReplyError(`Client reply exceeds the ${MAX_REQUEST_LENGTH}-character limit.`);
      return;
    }

    setReplyLoading(true);
    setReplyError('');

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'reply',
          originalRequest: analyzedRequest,
          currentPoints: points,
          clientReply: trimmedReply,
        }),
      });

      let data = {};
      try {
        data = await res.json();
      } catch {
        throw new Error(`Server returned an invalid response (${res.status}).`);
      }

      if (!res.ok) {
        throw new Error(data.error || `Reply analysis failed with status ${res.status}.`);
      }

      setReplyAnalysis({
        resolved: Array.isArray(data.resolved) ? data.resolved : [],
        conflicts: Array.isArray(data.conflicts) ? data.conflicts : [],
        newPoints: Array.isArray(data.newPoints) ? data.newPoints : [],
      });
    } catch (err) {
      setReplyError(err.message || 'Unable to analyze client reply. Please try again.');
    } finally {
      setReplyLoading(false);
    }
  }

  function handleAcceptResolved(item) {
    setPoints((prev) => {
      const idx =
        item.targetIndex >= 0 && item.targetIndex < prev.length
          ? item.targetIndex
          : prev.findIndex((p) => p.category.toLowerCase() === item.category.toLowerCase());

      if (idx !== -1) {
        return prev.map((p, i) =>
          i === idx
            ? {
                ...p,
                label: 'Confirmed',
                text: item.text,
                quote: item.quote,
                quoteUnverified: Boolean(item.quoteUnverified),
                question: '',
              }
            : p
        );
      }

      return [
        ...prev,
        {
          category: item.category,
          text: item.text,
          label: 'Confirmed',
          quote: item.quote,
          quoteUnverified: Boolean(item.quoteUnverified),
          question: '',
          priority: item.priority || 2,
          options: [],
        },
      ];
    });

    setBriefLines((prev) => syncBriefLineForConfirmed(prev, item.category, item.text));
    setReplyHistory((prev) => [
      { action: `Accepted "${item.category}"`, text: item.text, at: new Date().toLocaleTimeString() },
      ...prev,
    ]);
    setReplyAnalysis((prev) =>
      prev ? { ...prev, resolved: prev.resolved.filter((r) => r.id !== item.id) } : prev
    );
  }

  function handleDismissResolved(id) {
    setReplyAnalysis((prev) =>
      prev ? { ...prev, resolved: prev.resolved.filter((r) => r.id !== id) } : prev
    );
  }

  function handleResolveConflict(conflict, choice) {
    if (choice === 'reply') {
      setPoints((prev) => {
        const idx =
          conflict.targetIndex >= 0 && conflict.targetIndex < prev.length
            ? conflict.targetIndex
            : prev.findIndex((p) => p.category.toLowerCase() === conflict.category.toLowerCase());

        if (idx !== -1) {
          return prev.map((p, i) =>
            i === idx
              ? {
                  ...p,
                  label: conflict.replyQuote ? 'Confirmed' : 'Unclear',
                  text: conflict.replyText,
                  quote: conflict.replyQuote,
                  quoteUnverified: !conflict.replyQuote,
                  question: conflict.replyQuote ? '' : 'Reply quote could not be verified — please check.',
                }
              : p
          );
        }
        return prev;
      });
      setBriefLines((prev) => syncBriefLineForConfirmed(prev, conflict.category, conflict.replyText));
    }

    setReplyHistory((prev) => [
      {
        action:
          choice === 'reply'
            ? `Conflict "${conflict.category}": used client reply`
            : `Conflict "${conflict.category}": kept original`,
        text: choice === 'reply' ? conflict.replyText : conflict.originalText,
        at: new Date().toLocaleTimeString(),
      },
      ...prev,
    ]);

    setReplyAnalysis((prev) =>
      prev ? { ...prev, conflicts: prev.conflicts.filter((c) => c.id !== conflict.id) } : prev
    );
  }

  function handleAddNewReplyPoint(item, targetLabel) {
    const newPoint = {
      category: item.category,
      text: item.text,
      label: targetLabel,
      quote: item.quote,
      quoteUnverified: Boolean(item.quoteUnverified),
      question: targetLabel === 'Confirmed' ? '' : item.question || 'Please confirm this new requirement.',
      priority: item.priority || 2,
      options: item.options || [],
    };

    setPoints((prev) => [...prev, newPoint]);
    if (targetLabel === 'Confirmed') {
      setBriefLines((prev) => syncBriefLineForConfirmed(prev, item.category, item.text));
    }
    setReplyHistory((prev) => [
      {
        action: `Added "${item.category}" as ${targetLabel}`,
        text: item.text,
        at: new Date().toLocaleTimeString(),
      },
      ...prev,
    ]);
    setReplyAnalysis((prev) =>
      prev ? { ...prev, newPoints: prev.newPoints.filter((n) => n.id !== item.id) } : prev
    );
  }

  function handleClear() {
    setRequestText('');
    setAnalyzedRequest('');
    setPoints([]);
    setSelectedPointIndex(null);
    setBriefLines([]);
    setCheckedDeliverables({});
    setQuestionDrafts({});
    setUsedModel('');
    setReplyOpen(false);
    setReplyText('');
    setReplyAnalysis(null);
    setReplyHistory([]);
    setReplyError('');
    setError('');
    setCopiedTarget('');
    setActiveTab('all');
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  function handleToggleDeliverable(key) {
    setCheckedDeliverables((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }

  function handleSelectChoice(pointIndex, choice) {
    setQuestionDrafts((prev) => {
      const current = prev[pointIndex] || { selected: '', custom: '' };
      const nextSelected = current.selected === choice ? '' : choice;
      return {
        ...prev,
        [pointIndex]: { ...current, selected: nextSelected },
      };
    });
  }

  function handleCustomChoiceText(pointIndex, custom) {
    setQuestionDrafts((prev) => {
      const current = prev[pointIndex] || { selected: 'Something else', custom: '' };
      return {
        ...prev,
        [pointIndex]: { ...current, selected: 'Something else', custom },
      };
    });
  }

  function handleBriefChange(id, field, value) {
    setBriefLines((prev) =>
      prev.map((line) =>
        line.id === id ? { ...line, [field]: value, edited: true } : line
      )
    );
  }

  function handleAddBriefLine() {
    setBriefLines((prev) => [
      ...prev,
      {
        id: `brief-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category: 'Custom',
        text: '',
        edited: true,
      },
    ]);
  }

  function handleDeleteBriefLine(id) {
    setBriefLines((prev) => prev.filter((line) => line.id !== id));
  }

  async function copyText(target, text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      setTimeout(() => setCopiedTarget((curr) => (curr === target ? '' : curr)), 2000);
    } catch {
      setError('Could not copy to clipboard. Please copy manually.');
    }
  }

  function handleCopyBrief() {
    const formatted = briefLines
      .map((line) => `- ${line.category}: ${line.text || 'To be confirmed'}${line.edited ? ' (Edited)' : ''}`)
      .join('\n');
    copyText('brief', formatted || 'No brief lines.');
  }

  function handleCopyQuestions() {
    const ranked = getRankedQuestions(points);
    const formatted = ranked
      .map((q, idx) => {
        const draft = questionDrafts[q.pointIndex];
        let suggestionNote = '';
        if (draft?.selected) {
          const detail =
            draft.selected === 'Something else' && draft.custom?.trim()
              ? `Something else: ${draft.custom.trim()}`
              : draft.selected;
          suggestionNote = `\n   Suggested option (not yet confirmed): ${detail}`;
        }
        return `${idx + 1}. [${q.tierLabel}] ${q.category}: ${q.question || q.text}\n   Reason: ${q.reason}${suggestionNote}`;
      })
      .join('\n\n');
    copyText('questions', formatted || 'No open questions.');
  }

  function handleExportMarkdown() {
    const timestamp = new Date().toISOString();
    const checklistMd =
      confirmedDeliverables.length > 0
        ? confirmedDeliverables
            .map((item) => {
              const checked = Boolean(checkedDeliverables[`deliv-${item.originalIndex}`]);
              return `- [${checked ? 'x' : ' '}] **${item.category}:** ${item.text}`;
            })
            .join('\n')
        : '_No confirmed deliverables yet._';

    const briefMd =
      briefLines.length > 0
        ? briefLines
            .map(
              (line) =>
                `- **${line.category}:** ${line.text || 'To be confirmed'}${line.edited ? ' _(Edited)_' : ''}`
            )
            .join('\n')
        : '_No brief lines._';

    const questionsMd =
      rankedQuestions.length > 0
        ? rankedQuestions
            .map((q, idx) => {
              const draft = questionDrafts[q.pointIndex];
              let draftLine = '';
              if (draft?.selected) {
                const detail =
                  draft.selected === 'Something else' && draft.custom?.trim()
                    ? `Something else: ${draft.custom.trim()}`
                    : draft.selected;
                draftLine = `\n   - Suggested option (not yet confirmed): ${detail}`;
              }
              return `${idx + 1}. **[${q.tierLabel}] ${q.category}:** ${q.question || q.text}\n   - _Why ask:_ ${q.reason}${draftLine}`;
            })
            .join('\n')
        : '_No open questions._';

    const md = [
      '# BriefReady Project Brief',
      '',
      `**Brief Readiness Score:** ${readinessScore}%`,
      `**Summary:** ${counts.Confirmed} Confirmed · ${counts.Unclear} Unclear · ${counts.Missing} Missing`,
      '',
      '## Confirmed Deliverables Checklist',
      checklistMd,
      '',
      '## Editable Brief',
      briefMd,
      '',
      '## Ranked Client Questions',
      questionsMd,
      '',
      '---',
      `Exported: ${timestamp}`,
      'Generated by BriefReady — verified quotes only.',
    ].join('\n');

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'briefready-brief.md';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function handlePrintPdf() {
    window.print();
  }

  const counts = points.reduce(
    (acc, p) => {
      acc[p.label] = (acc[p.label] || 0) + 1;
      return acc;
    },
    { Confirmed: 0, Unclear: 0, Missing: 0 }
  );

  const readinessScore =
    points.length > 0 ? Math.round((counts.Confirmed / points.length) * 100) : 0;

  const confirmedDeliverables = points
    .map((p, idx) => ({ ...p, originalIndex: idx }))
    .filter((p) => p.label === 'Confirmed');

  const doneDeliverablesCount = confirmedDeliverables.filter((item) =>
    Boolean(checkedDeliverables[`deliv-${item.originalIndex}`])
  ).length;

  const rankedQuestions = getRankedQuestions(points);

  const selectedPoint =
    selectedPointIndex !== null ? points[selectedPointIndex] || null : null;

  const isNearLimit = requestText.length >= MAX_REQUEST_LENGTH - 200;
  const showSection = (section) => activeTab === 'all' || activeTab === section;

  return (
    <div className="print-root min-h-screen overflow-x-hidden bg-[#f2eee6] text-[#14161a] transition-colors duration-200 dark:bg-[#14161a] dark:text-[#f2eee6]">
      {/* Top Editorial Header Bar */}
      <header className="border-b border-[#e4ded2] bg-[#faf8f4]/95 backdrop-blur-xs dark:border-[#2b2f36] dark:bg-[#1b1e23]/95">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3 sm:items-center">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#ff5a36] text-sm font-bold text-white shadow-xs">
              BR
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[#14161a] dark:text-[#f2eee6] sm:text-xl">
                BriefReady
              </h1>
              <p className="text-xs text-[#4f5053] dark:text-[#c8c4bc] sm:text-sm">
                Turn vague client requests into verified briefs
              </p>
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e4ded2] bg-[#ebe6dc] px-3 py-1 text-xs font-medium text-[#4f5053] dark:border-[#2b2f36] dark:bg-[#23272e] dark:text-[#c8c4bc]">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5a36]" aria-hidden="true" />
              Privacy: No names, phone numbers, or passwords — text is sent to Gemini
            </span>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e4ded2] bg-[#faf8f4] px-3 py-1.5 text-xs font-semibold text-[#14161a] transition hover:bg-[#ebe6dc] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] focus:ring-offset-2 focus:ring-offset-[#f2eee6] dark:border-[#2b2f36] dark:bg-[#23272e] dark:text-[#f2eee6] dark:hover:bg-[#2b2f36] dark:focus:ring-offset-[#14161a]"
            >
              <span aria-hidden="true">{theme === 'dark' ? '☀️' : '🌙'}</span>
              {theme === 'dark' ? 'Light mode' : 'Dark mode'}
            </button>

            {(requestText || points.length > 0) && (
              <button
                type="button"
                onClick={handleClear}
                className="rounded-lg border border-[#e4ded2] bg-[#faf8f4] px-3 py-1.5 text-xs font-semibold text-[#4f5053] transition hover:bg-[#ebe6dc] hover:text-[#14161a] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] focus:ring-offset-2 focus:ring-offset-[#f2eee6] dark:border-[#2b2f36] dark:bg-[#23272e] dark:text-[#c8c4bc] dark:hover:bg-[#2b2f36] dark:hover:text-[#f2eee6] dark:focus:ring-offset-[#14161a]"
              >
                Clear saved work
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Request Input + Controls + Highlighted Quote Viewer */}
          <div className="no-print min-w-0 space-y-5 lg:sticky lg:top-6 lg:col-span-5">
            <form
              onSubmit={handleAnalyze}
              className="space-y-4 rounded-xl border border-[#e4ded2] bg-[#faf8f4] p-5 shadow-[0_1px_2px_rgba(20,22,26,0.04)] dark:border-[#2b2f36] dark:bg-[#1b1e23]"
            >
              {/* Sample Demo Chips */}
              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#727376] dark:text-[#8f9094]">
                  Try sample
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {SAMPLE_REQUESTS.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() => {
                        setRequestText(sample.text);
                        setSelectedPointIndex(null);
                        setError('');
                      }}
                      className="rounded-full border border-[#e4ded2] bg-[#ebe6dc] px-2.5 py-1 text-xs font-medium text-[#4f5053] transition hover:border-[#ff5a36]/50 hover:text-[#14161a] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] dark:border-[#2b2f36] dark:bg-[#23272e] dark:text-[#c8c4bc] dark:hover:border-[#ff5a36]/50 dark:hover:text-[#f2eee6]"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="project-request" className="text-sm font-semibold text-[#14161a] dark:text-[#f2eee6]">
                  Client Project Request
                </label>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                    isNearLimit
                      ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300'
                      : 'border-[#e4ded2] bg-[#ebe6dc] text-[#4f5053] dark:border-[#2b2f36] dark:bg-[#23272e] dark:text-[#8f9094]'
                  }`}
                  aria-live="polite"
                >
                  {requestText.length} / {MAX_REQUEST_LENGTH}
                </span>
              </div>

              <textarea
                id="project-request"
                rows={7}
                maxLength={MAX_REQUEST_LENGTH}
                value={requestText}
                onChange={(e) => {
                  setRequestText(e.target.value);
                  setSelectedPointIndex(null);
                  if (error) setError('');
                }}
                placeholder="Paste the client's email, message, or project brief here..."
                className="w-full rounded-lg border border-[#e4ded2] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#14161a] placeholder:text-[#727376] transition focus:border-[#ff5a36] focus:outline-none focus:ring-2 focus:ring-[#ff5a36]/25 dark:border-[#2b2f36] dark:bg-[#14161a] dark:text-[#f2eee6] dark:placeholder:text-[#8f9094]"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-[#727376] dark:text-[#8f9094]">
                  {usedModel ? `Model: ${usedModel}` : 'Ready to analyze'}
                </span>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleClear}
                    disabled={loading || (!requestText && points.length === 0)}
                    className="rounded-lg border border-[#e4ded2] bg-[#f2eee6] px-3.5 py-2 text-sm font-medium text-[#4f5053] transition hover:bg-[#e4ded2] hover:text-[#14161a] disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[#ff5a36] focus:ring-offset-2 focus:ring-offset-[#faf8f4] dark:border-[#2b2f36] dark:bg-[#23272e] dark:text-[#c8c4bc] dark:hover:bg-[#2b2f36] dark:hover:text-[#f2eee6] dark:focus:ring-offset-[#1b1e23]"
                  >
                    Clear
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#ff5a36] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#e84b29] disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#ff5a36] focus:ring-offset-2 focus:ring-offset-[#faf8f4] dark:focus:ring-offset-[#1b1e23]"
                  >
                    {loading && (
                      <svg
                        className="h-4 w-4 animate-spin text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                    )}
                    {loading ? 'Analyzing...' : 'Analyze'}
                  </button>
                </div>
              </div>
            </form>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300"
              >
                Error: {error}
              </div>
            )}

            {/* Highlighted Quote Viewer */}
            {analyzedRequest && (
              <section
                ref={quoteViewerRef}
                aria-label="Highlighted quote in original request"
                className={`space-y-2.5 rounded-xl border p-4 shadow-[0_1px_2px_rgba(20,22,26,0.04)] transition ${
                  selectedPoint
                    ? 'border-[#ff5a36]/50 bg-[#faf8f4] dark:border-[#ff5a36]/50 dark:bg-[#1b1e23]'
                    : 'border-[#e4ded2] bg-[#faf8f4] dark:border-[#2b2f36] dark:bg-[#1b1e23]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4f5053] dark:text-[#c8c4bc]">
                    {selectedPoint
                      ? `Quote Highlight — ${selectedPoint.category}`
                      : 'Quote Viewer'}
                  </h2>
                  {selectedPoint && (
                    <button
                      type="button"
                      onClick={() => setSelectedPointIndex(null)}
                      className="rounded-md px-2 py-1 text-xs font-semibold text-[#ff5a36] transition hover:bg-[#ff5a36]/10 focus:outline-none focus:ring-2 focus:ring-[#ff5a36]"
                    >
                      Clear highlight
                    </button>
                  )}
                </div>

                {selectedPoint ? (
                  selectedPoint.quote ? (
                    <p className="whitespace-pre-wrap break-words rounded-lg border border-[#e4ded2] bg-white p-3.5 text-sm leading-relaxed text-[#14161a] dark:border-[#2b2f36] dark:bg-[#14161a] dark:text-[#f2eee6]">
                      {renderHighlightedRequest(analyzedRequest, selectedPoint.quote)}
                    </p>
                  ) : (
                    <p className="rounded-lg border border-[#e4ded2] bg-[#f2eee6] p-3 text-xs text-[#4f5053] dark:border-[#2b2f36] dark:bg-[#14161a] dark:text-[#c8c4bc]">
                      No matching verbatim quote in the original request for this point.
                    </p>
                  )
                ) : (
                  <p className="text-xs text-[#727376] dark:text-[#8f9094]">
                    Click any point on the right to highlight its exact quote in the original request.
                  </p>
                )}
              </section>
            )}
          </div>

          {/* Right Column: Results Workspace */}
          <div className="min-w-0 space-y-5 lg:col-span-7">
            {points.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#e4ded2] bg-[#faf8f4] p-8 text-center dark:border-[#2b2f36] dark:bg-[#1b1e23]">
                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#ff5a36]/10 text-[#ff5a36]">
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                </div>
                <h2 className="text-base font-semibold text-[#14161a] dark:text-[#f2eee6]">
                  No brief analyzed yet
                </h2>
                <p className="mx-auto mt-1 max-w-md text-sm text-[#4f5053] dark:text-[#c8c4bc]">
                  Pick a sample or paste a client request on the left and click{' '}
                  <span className="font-semibold text-[#ff5a36]">Analyze</span> to generate verified points, a deliverables checklist, an editable brief, and ranked client questions.
                </p>
              </div>
            ) : (
              <>
                {/* (a) Brief Readiness Score + Summary Counts Bar + Section Tabs */}
                <div className="print-card space-y-4 rounded-xl border border-[#e4ded2] bg-[#faf8f4] p-4 shadow-[0_1px_2px_rgba(20,22,26,0.04)] dark:border-[#2b2f36] dark:bg-[#1b1e23]">
                  {/* Brief Readiness Score */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-semibold text-[#14161a] dark:text-[#f2eee6]">
                          Brief Readiness Score
                        </h2>
                        <p className="text-xs text-[#4f5053] dark:text-[#c8c4bc]">
                          {counts.Confirmed} Confirmed · {counts.Unclear} Unclear · {counts.Missing} Missing
                        </p>
                      </div>
                      <span
                        className={`text-xl font-bold tabular-nums ${
                          readinessScore >= 75
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-[#ff5a36]'
                        }`}
                      >
                        {readinessScore}%
                      </span>
                    </div>

                    <div
                      className="h-2.5 w-full overflow-hidden rounded-full bg-[#e4ded2] dark:bg-[#2b2f36]"
                      role="progressbar"
                      aria-valuenow={readinessScore}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="Brief readiness score"
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          readinessScore >= 75 ? 'bg-emerald-600' : 'bg-[#ff5a36]'
                        }`}
                        style={{ width: `${readinessScore}%` }}
                      />
                    </div>
                  </div>

                  {/* Status Pills + Export Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e4ded2] pt-3 dark:border-[#2b2f36]">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                      <span className={`inline-flex items-center rounded-full px-3 py-1 ${LABEL_STYLES.Confirmed}`}>
                        {counts.Confirmed} Confirmed
                      </span>
                      <span className={`inline-flex items-center rounded-full px-3 py-1 ${LABEL_STYLES.Unclear}`}>
                        {counts.Unclear} Unclear
                      </span>
                      <span className={`inline-flex items-center rounded-full px-3 py-1 ${LABEL_STYLES.Missing}`}>
                        {counts.Missing} Missing
                      </span>
                    </div>

                    <div className="no-print flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleExportMarkdown}
                        className="rounded-lg border border-[#e4ded2] bg-white px-2.5 py-1 text-xs font-semibold text-[#14161a] transition hover:bg-[#ebe6dc] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] dark:border-[#2b2f36] dark:bg-[#23272e] dark:text-[#f2eee6] dark:hover:bg-[#2b2f36]"
                      >
                        Export .md
                      </button>
                      <button
                        type="button"
                        onClick={handlePrintPdf}
                        className="rounded-lg border border-[#e4ded2] bg-white px-2.5 py-1 text-xs font-semibold text-[#14161a] transition hover:bg-[#ebe6dc] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] dark:border-[#2b2f36] dark:bg-[#23272e] dark:text-[#f2eee6] dark:hover:bg-[#2b2f36]"
                      >
                        Print / PDF
                      </button>
                    </div>
                  </div>

                  {/* Section Tabs */}
                  <div
                    className="flex flex-wrap gap-1.5 border-t border-[#e4ded2] pt-3 dark:border-[#2b2f36]"
                    role="tablist"
                    aria-label="Workspace sections"
                  >
                    {RIGHT_TABS.map((tab) => {
                      const isActive = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => setActiveTab(tab.id)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#ff5a36] focus:ring-offset-1 focus:ring-offset-[#faf8f4] dark:focus:ring-offset-[#1b1e23] ${
                            isActive
                              ? 'bg-[#ff5a36] text-white shadow-xs'
                              : 'bg-[#ebe6dc] text-[#4f5053] hover:bg-[#e4ded2] hover:text-[#14161a] dark:bg-[#23272e] dark:text-[#c8c4bc] dark:hover:bg-[#2b2f36] dark:hover:text-[#f2eee6]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Step 4: Collapsible Update from Client Reply */}
                <section className="no-print rounded-xl border border-[#e4ded2] bg-[#faf8f4] p-4 shadow-[0_1px_2px_rgba(20,22,26,0.04)] dark:border-[#2b2f36] dark:bg-[#1b1e23]">
                  <button
                    type="button"
                    aria-expanded={replyOpen}
                    onClick={() => setReplyOpen((o) => !o)}
                    className="flex w-full items-center justify-between gap-2 text-left focus:outline-none focus:ring-2 focus:ring-[#ff5a36] rounded-lg"
                  >
                    <div>
                      <h2 className="text-sm font-semibold text-[#14161a] dark:text-[#f2eee6]">
                        Update from Client Reply
                      </h2>
                      <p className="text-xs text-[#727376] dark:text-[#8f9094]">
                        Paste a client&apos;s follow-up email to resolve open points, detect conflicts, or add new items.
                      </p>
                    </div>
                    <span className="rounded-md border border-[#e4ded2] bg-[#ebe6dc] px-2.5 py-1 text-xs font-semibold text-[#14161a] dark:border-[#2b2f36] dark:bg-[#23272e] dark:text-[#f2eee6]">
                      {replyOpen ? 'Hide' : 'Open'}
                    </span>
                  </button>

                  {replyOpen && (
                    <div className="mt-4 space-y-4 border-t border-[#e4ded2] pt-4 dark:border-[#2b2f36]">
                      <form onSubmit={handleAnalyzeReply} className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <label htmlFor="client-reply" className="text-xs font-semibold text-[#14161a] dark:text-[#f2eee6]">
                            Client Follow-up Reply
                          </label>
                          <span className="text-xs text-[#727376] dark:text-[#8f9094]">
                            {replyText.length} / {MAX_REQUEST_LENGTH}
                          </span>
                        </div>
                        <textarea
                          id="client-reply"
                          rows={4}
                          maxLength={MAX_REQUEST_LENGTH}
                          value={replyText}
                          onChange={(e) => {
                            setReplyText(e.target.value);
                            if (replyError) setReplyError('');
                          }}
                          placeholder="Paste the client's reply here..."
                          className="w-full rounded-lg border border-[#e4ded2] bg-white px-3 py-2 text-sm text-[#14161a] placeholder:text-[#727376] focus:border-[#ff5a36] focus:outline-none focus:ring-2 focus:ring-[#ff5a36]/25 dark:border-[#2b2f36] dark:bg-[#14161a] dark:text-[#f2eee6] dark:placeholder:text-[#8f9094]"
                        />
                        <div className="flex justify-end">
                          <button
                            type="submit"
                            disabled={replyLoading}
                            className="inline-flex items-center gap-2 rounded-lg bg-[#ff5a36] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#e84b29] disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#ff5a36] focus:ring-offset-2 dark:focus:ring-offset-[#1b1e23]"
                          >
                            {replyLoading ? 'Analyzing Reply...' : 'Analyze Reply'}
                          </button>
                        </div>
                      </form>

                      {replyError && (
                        <div
                          role="alert"
                          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300"
                        >
                          Error: {replyError}
                        </div>
                      )}

                      {replyAnalysis && (
                        <div className="space-y-4">
                          {/* Resolved items */}
                          {replyAnalysis.resolved.length > 0 && (
                            <div className="space-y-2">
                              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                                Resolved Points ({replyAnalysis.resolved.length})
                              </h3>
                              {replyAnalysis.resolved.map((item) => (
                                <div
                                  key={item.id}
                                  className="space-y-2 rounded-lg border border-[#e4ded2] bg-white p-3 dark:border-[#2b2f36] dark:bg-[#14161a]"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-[#14161a] dark:text-[#f2eee6]">
                                      {item.category}
                                    </span>
                                    <span
                                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                                        item.quoteUnverified ? LABEL_STYLES.Unclear : LABEL_STYLES.Confirmed
                                      }`}
                                    >
                                      {item.quoteUnverified ? 'Unclear (Unverified quote)' : 'Verified in reply'}
                                    </span>
                                  </div>
                                  <p className="text-sm text-[#14161a] dark:text-[#f2eee6]">{item.text}</p>
                                  {item.quote && (
                                    <blockquote className="border-l-2 border-emerald-500 pl-2.5 text-xs italic text-[#4f5053] dark:text-[#c8c4bc]">
                                      &ldquo;{item.quote}&rdquo;
                                    </blockquote>
                                  )}
                                  {item.warning && (
                                    <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                                      {item.warning}
                                    </p>
                                  )}
                                  <div className="flex flex-wrap gap-2 pt-1">
                                    <button
                                      type="button"
                                      onClick={() => handleAcceptResolved(item)}
                                      className="rounded-md bg-emerald-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-[#ff5a36]"
                                    >
                                      Accept
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDismissResolved(item.id)}
                                      className="rounded-md border border-[#e4ded2] bg-[#f2eee6] px-3 py-1 text-xs font-medium text-[#4f5053] transition hover:bg-[#e4ded2] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] dark:border-[#2b2f36] dark:bg-[#23272e] dark:text-[#c8c4bc]"
                                    >
                                      Dismiss
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Conflicts */}
                          {replyAnalysis.conflicts.length > 0 && (
                            <div className="space-y-2">
                              <h3 className="text-xs font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                                Conflicts Detected ({replyAnalysis.conflicts.length})
                              </h3>
                              {replyAnalysis.conflicts.map((conflict) => (
                                <div
                                  key={conflict.id}
                                  className="space-y-2.5 rounded-lg border border-rose-200 bg-white p-3 dark:border-rose-800/70 dark:bg-[#14161a]"
                                >
                                  <span className="text-xs font-semibold text-[#14161a] dark:text-[#f2eee6]">
                                    {conflict.category}
                                  </span>
                                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                    <div className="rounded-md border border-[#e4ded2] bg-[#faf8f4] p-2.5 dark:border-[#2b2f36] dark:bg-[#1b1e23]">
                                      <div className="text-[11px] font-semibold uppercase text-[#727376] dark:text-[#8f9094]">
                                        Original
                                      </div>
                                      <p className="mt-1 text-xs font-medium text-[#14161a] dark:text-[#f2eee6]">
                                        {conflict.originalText}
                                      </p>
                                      {conflict.originalQuote && (
                                        <p className="mt-1 text-xs italic text-[#4f5053] dark:text-[#c8c4bc]">
                                          &ldquo;{conflict.originalQuote}&rdquo;
                                        </p>
                                      )}
                                    </div>
                                    <div className="rounded-md border border-amber-200 bg-amber-50/50 p-2.5 dark:border-amber-800/60 dark:bg-amber-950/30">
                                      <div className="text-[11px] font-semibold uppercase text-amber-800 dark:text-amber-300">
                                        Client Reply
                                      </div>
                                      <p className="mt-1 text-xs font-medium text-[#14161a] dark:text-[#f2eee6]">
                                        {conflict.replyText}
                                      </p>
                                      {conflict.replyQuote && (
                                        <p className="mt-1 text-xs italic text-[#4f5053] dark:text-[#c8c4bc]">
                                          &ldquo;{conflict.replyQuote}&rdquo;
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleResolveConflict(conflict, 'original')}
                                      className="rounded-md border border-[#e4ded2] bg-[#f2eee6] px-3 py-1 text-xs font-semibold text-[#14161a] transition hover:bg-[#e4ded2] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] dark:border-[#2b2f36] dark:bg-[#23272e] dark:text-[#f2eee6]"
                                    >
                                      Keep Original
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleResolveConflict(conflict, 'reply')}
                                      className="rounded-md bg-[#ff5a36] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#e84b29] focus:outline-none focus:ring-2 focus:ring-[#ff5a36]"
                                    >
                                      Use Client Reply
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* New Points */}
                          {replyAnalysis.newPoints.length > 0 && (
                            <div className="space-y-2">
                              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#ff5a36]">
                                New Points in Reply ({replyAnalysis.newPoints.length})
                              </h3>
                              {replyAnalysis.newPoints.map((item) => (
                                <div
                                  key={item.id}
                                  className="space-y-2 rounded-lg border border-[#e4ded2] bg-white p-3 dark:border-[#2b2f36] dark:bg-[#14161a]"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-[#14161a] dark:text-[#f2eee6]">
                                      {item.category}
                                    </span>
                                    {item.quoteUnverified && (
                                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${LABEL_STYLES.Unclear}`}>
                                        Unverified quote
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-sm text-[#14161a] dark:text-[#f2eee6]">{item.text}</p>
                                  {item.quote && (
                                    <blockquote className="border-l-2 border-[#ff5a36] pl-2.5 text-xs italic text-[#4f5053] dark:text-[#c8c4bc]">
                                      &ldquo;{item.quote}&rdquo;
                                    </blockquote>
                                  )}
                                  {item.warning && (
                                    <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                                      {item.warning}
                                    </p>
                                  )}
                                  <div className="flex flex-wrap gap-2 pt-1">
                                    <button
                                      type="button"
                                      onClick={() => handleAddNewReplyPoint(item, 'Confirmed')}
                                      className="rounded-md bg-emerald-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-[#ff5a36]"
                                    >
                                      Add as Confirmed
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleAddNewReplyPoint(item, 'Unclear')}
                                      className="rounded-md border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-[#ff5a36] dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300"
                                    >
                                      Add as Unclear
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {replyAnalysis.resolved.length === 0 &&
                            replyAnalysis.conflicts.length === 0 &&
                            replyAnalysis.newPoints.length === 0 && (
                              <p className="text-xs text-[#727376] dark:text-[#8f9094]">
                                No pending reply updates left to review.
                              </p>
                            )}
                        </div>
                      )}

                      {replyHistory.length > 0 && (
                        <div className="space-y-1 border-t border-[#e4ded2] pt-3 dark:border-[#2b2f36]">
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#727376] dark:text-[#8f9094]">
                            Reply Update History
                          </div>
                          <ul className="space-y-1 text-xs text-[#4f5053] dark:text-[#c8c4bc]">
                            {replyHistory.slice(0, 5).map((entry, idx) => (
                              <li key={`${entry.at}-${idx}`}>
                                <span className="font-medium text-[#14161a] dark:text-[#f2eee6]">
                                  {entry.action}
                                </span>{' '}
                                <span className="text-[#727376] dark:text-[#8f9094]">({entry.at})</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </section>

                {/* (b) Labelled Points */}
                {showSection('points') && (
                  <section className="print-card space-y-3 rounded-xl border border-[#e4ded2] bg-[#faf8f4] p-5 shadow-[0_1px_2px_rgba(20,22,26,0.04)] dark:border-[#2b2f36] dark:bg-[#1b1e23]">
                    <div>
                      <h2 className="text-base font-semibold text-[#14161a] dark:text-[#f2eee6]">
                        Labelled Points
                      </h2>
                      <p className="no-print text-xs text-[#727376] dark:text-[#8f9094]">
                        Click any point to highlight its quote in the original request.
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      {points.map((point, index) => {
                        const isSelected = selectedPointIndex === index;
                        return (
                          <button
                            key={`${point.category}-${index}`}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => handleSelectPoint(index)}
                            className={`w-full space-y-2.5 rounded-xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-[#ff5a36] focus:ring-offset-2 focus:ring-offset-[#faf8f4] dark:focus:ring-offset-[#1b1e23] ${
                              isSelected
                                ? 'border-[#ff5a36] bg-white ring-1 ring-[#ff5a36] dark:bg-[#14161a]'
                                : 'border-[#e4ded2] bg-white hover:border-[#ff5a36]/50 hover:bg-[#faf8f4] dark:border-[#2b2f36] dark:bg-[#14161a] dark:hover:border-[#ff5a36]/50'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                    LABEL_STYLES[point.label] || LABEL_STYLES.Unclear
                                  }`}
                                >
                                  {point.label}
                                </span>
                                <span className="rounded-md border border-[#e4ded2] bg-[#ebe6dc] px-2 py-0.5 text-xs font-medium text-[#4f5053] dark:border-[#2b2f36] dark:bg-[#23272e] dark:text-[#c8c4bc]">
                                  {point.category}
                                </span>
                                {point.quoteUnverified && (
                                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300">
                                    Unverified quote — check this
                                  </span>
                                )}
                              </div>
                              <span
                                className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                                  PRIORITY_STYLES[point.priority] || PRIORITY_STYLES[2]
                                }`}
                              >
                                {PRIORITY_LABELS[point.priority] || PRIORITY_LABELS[2]}
                              </span>
                            </div>

                            <p className="text-sm font-medium text-[#14161a] dark:text-[#f2eee6]">
                              {point.text}
                            </p>

                            {point.quote && (
                              <blockquote className="border-l-2 border-[#ff5a36] pl-3 text-xs italic text-[#4f5053] dark:text-[#c8c4bc]">
                                &ldquo;{point.quote}&rdquo;
                              </blockquote>
                            )}

                            <div className="flex items-center justify-between gap-2 pt-0.5 text-xs text-[#727376] dark:text-[#8f9094]">
                              <span>
                                {point.quote
                                  ? isSelected
                                    ? 'Highlighted in request'
                                    : 'Click to highlight quote'
                                  : 'No quote in request'}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* (c) Deliverables Checklist (Confirmed only) */}
                {showSection('checklist') && (
                  <section className="print-card space-y-3.5 rounded-xl border border-[#e4ded2] bg-[#faf8f4] p-5 shadow-[0_1px_2px_rgba(20,22,26,0.04)] dark:border-[#2b2f36] dark:bg-[#1b1e23]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base font-semibold text-[#14161a] dark:text-[#f2eee6]">
                          Deliverables Checklist
                        </h2>
                        <p className="text-xs text-[#727376] dark:text-[#8f9094]">
                          Built strictly from Confirmed points in the client&apos;s request.
                        </p>
                      </div>
                      {confirmedDeliverables.length > 0 && (
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {doneDeliverablesCount} / {confirmedDeliverables.length} done
                        </span>
                      )}
                    </div>

                    {confirmedDeliverables.length > 0 ? (
                      <ul className="space-y-2">
                        {confirmedDeliverables.map((item) => {
                          const key = `deliv-${item.originalIndex}`;
                          const checked = Boolean(checkedDeliverables[key]);
                          return (
                            <li
                              key={key}
                              className={`flex items-start gap-3 rounded-lg border p-3 transition ${
                                checked
                                  ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-800/60 dark:bg-emerald-950/30'
                                  : 'border-[#e4ded2] bg-white hover:bg-[#f2eee6]/50 dark:border-[#2b2f36] dark:bg-[#14161a] dark:hover:bg-[#23272e]'
                              }`}
                            >
                              <input
                                id={key}
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleToggleDeliverable(key)}
                                className="mt-0.5 h-4 w-4 rounded border-[#e4ded2] accent-[#ff5a36] focus:ring-2 focus:ring-[#ff5a36] dark:border-[#2b2f36]"
                              />
                              <label htmlFor={key} className="flex-1 cursor-pointer text-sm text-[#4f5053] dark:text-[#c8c4bc]">
                                <span className="font-semibold text-[#14161a] dark:text-[#f2eee6]">
                                  {item.category}:
                                </span>{' '}
                                <span className={checked ? 'line-through text-[#727376] dark:text-[#8f9094]' : ''}>
                                  {item.text}
                                </span>
                                {checked && (
                                  <span className="ml-2 inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
                                    Done
                                  </span>
                                )}
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="rounded-lg border border-[#e4ded2] bg-white p-3 text-sm text-[#4f5053] dark:border-[#2b2f36] dark:bg-[#14161a] dark:text-[#c8c4bc]">
                        No confirmed deliverables yet.
                      </p>
                    )}
                  </section>
                )}

                {/* (d) Editable Brief */}
                {showSection('brief') && (
                  <section className="print-card space-y-4 rounded-xl border border-[#e4ded2] bg-[#faf8f4] p-5 shadow-[0_1px_2px_rgba(20,22,26,0.04)] dark:border-[#2b2f36] dark:bg-[#1b1e23]">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-semibold text-[#14161a] dark:text-[#f2eee6]">
                          Editable Brief
                        </h2>
                        <p className="text-xs text-[#727376] dark:text-[#8f9094]">
                          Uses Confirmed points only; unconfirmed fields show &ldquo;To be confirmed&rdquo;.
                        </p>
                      </div>
                      <div className="no-print flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleCopyBrief}
                          className="rounded-lg border border-[#e4ded2] bg-white px-3 py-1.5 text-xs font-semibold text-[#14161a] transition hover:bg-[#ebe6dc] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] focus:ring-offset-2 focus:ring-offset-[#faf8f4] dark:border-[#2b2f36] dark:bg-[#23272e] dark:text-[#f2eee6] dark:hover:bg-[#2b2f36] dark:focus:ring-offset-[#1b1e23]"
                        >
                          {copiedTarget === 'brief' ? 'Copied!' : 'Copy brief'}
                        </button>
                        <button
                          type="button"
                          onClick={handleExportMarkdown}
                          className="rounded-lg border border-[#e4ded2] bg-white px-3 py-1.5 text-xs font-semibold text-[#14161a] transition hover:bg-[#ebe6dc] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] focus:ring-offset-2 focus:ring-offset-[#faf8f4] dark:border-[#2b2f36] dark:bg-[#23272e] dark:text-[#f2eee6] dark:hover:bg-[#2b2f36] dark:focus:ring-offset-[#1b1e23]"
                        >
                          Export .md
                        </button>
                        <button
                          type="button"
                          onClick={handlePrintPdf}
                          className="rounded-lg border border-[#e4ded2] bg-white px-3 py-1.5 text-xs font-semibold text-[#14161a] transition hover:bg-[#ebe6dc] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] focus:ring-offset-2 focus:ring-offset-[#faf8f4] dark:border-[#2b2f36] dark:bg-[#23272e] dark:text-[#f2eee6] dark:hover:bg-[#2b2f36] dark:focus:ring-offset-[#1b1e23]"
                        >
                          Print / PDF
                        </button>
                        <button
                          type="button"
                          onClick={handleAddBriefLine}
                          className="rounded-lg border border-[#ff5a36]/30 bg-[#ff5a36]/10 px-3 py-1.5 text-xs font-semibold text-[#ff5a36] transition hover:bg-[#ff5a36]/20 focus:outline-none focus:ring-2 focus:ring-[#ff5a36] focus:ring-offset-2 focus:ring-offset-[#faf8f4] dark:focus:ring-offset-[#1b1e23]"
                        >
                          + Add line
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {briefLines.map((line) => (
                        <div
                          key={line.id}
                          className="flex flex-col gap-2 rounded-lg border border-[#e4ded2] bg-[#f2eee6]/60 p-3 sm:flex-row sm:items-center dark:border-[#2b2f36] dark:bg-[#14161a]"
                        >
                          <input
                            type="text"
                            value={line.category}
                            onChange={(e) => handleBriefChange(line.id, 'category', e.target.value)}
                            aria-label="Brief field category"
                            className="w-full rounded-md border border-[#e4ded2] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#14161a] transition focus:border-[#ff5a36] focus:outline-none focus:ring-2 focus:ring-[#ff5a36]/25 sm:w-40 dark:border-[#2b2f36] dark:bg-[#1b1e23] dark:text-[#f2eee6]"
                          />
                          <input
                            type="text"
                            value={line.text}
                            onChange={(e) => handleBriefChange(line.id, 'text', e.target.value)}
                            placeholder="Enter requirement..."
                            aria-label="Brief field value"
                            className={`min-w-0 flex-1 rounded-md border border-[#e4ded2] bg-white px-2.5 py-1.5 text-sm transition focus:border-[#ff5a36] focus:outline-none focus:ring-2 focus:ring-[#ff5a36]/25 dark:border-[#2b2f36] dark:bg-[#1b1e23] ${
                              line.text === 'To be confirmed'
                                ? 'italic text-[#727376] dark:text-[#8f9094]'
                                : 'text-[#14161a] dark:text-[#f2eee6]'
                            }`}
                          />
                          <div className="flex items-center justify-end gap-2">
                            {line.edited && (
                              <span className="rounded-full border border-[#ff5a36]/30 bg-[#ff5a36]/10 px-2.5 py-0.5 text-xs font-medium text-[#ff5a36]">
                                Edited
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteBriefLine(line.id)}
                              className="rounded-md px-2.5 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-[#ff5a36] dark:text-rose-400 dark:hover:bg-rose-950/50"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                      {briefLines.length === 0 && (
                        <p className="text-xs text-[#727376] dark:text-[#8f9094]">
                          No lines in the brief. Click &ldquo;+ Add line&rdquo; to add one.
                        </p>
                      )}
                    </div>
                  </section>
                )}

                {/* (e) Ranked Client Questions */}
                {showSection('questions') && (
                  <section className="print-card space-y-4 rounded-xl border border-[#e4ded2] bg-[#faf8f4] p-5 shadow-[0_1px_2px_rgba(20,22,26,0.04)] dark:border-[#2b2f36] dark:bg-[#1b1e23]">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-semibold text-[#14161a] dark:text-[#f2eee6]">
                          Ranked Client Questions
                        </h2>
                        <p className="text-xs text-[#727376] dark:text-[#8f9094]">
                          Ordered by impact: 1) Changes what will be built, 2) Date and effort, 3) Look and details.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyQuestions}
                        className="no-print rounded-lg border border-[#e4ded2] bg-white px-3 py-1.5 text-xs font-semibold text-[#14161a] transition hover:bg-[#ebe6dc] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] focus:ring-offset-2 focus:ring-offset-[#faf8f4] dark:border-[#2b2f36] dark:bg-[#23272e] dark:text-[#f2eee6] dark:hover:bg-[#2b2f36] dark:focus:ring-offset-[#1b1e23]"
                      >
                        {copiedTarget === 'questions' ? 'Copied!' : 'Copy questions'}
                      </button>
                    </div>

                    {rankedQuestions.length > 0 ? (
                      <ol className="space-y-3">
                        {rankedQuestions.map((q, rankIdx) => {
                          const choices = (q.options || []).slice(0, 3);
                          const draft = questionDrafts[q.pointIndex] || { selected: '', custom: '' };
                          return (
                            <li
                              key={`q-${q.pointIndex}`}
                              className="space-y-2.5 rounded-xl border border-[#e4ded2] bg-white p-4 dark:border-[#2b2f36] dark:bg-[#14161a]"
                            >
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#ff5a36] text-[11px] font-bold text-white">
                                  {rankIdx + 1}
                                </span>
                                <span
                                  className={`rounded-full px-2.5 py-0.5 font-semibold ${
                                    LABEL_STYLES[q.label] || LABEL_STYLES.Unclear
                                  }`}
                                >
                                  {q.label}
                                </span>
                                <span className="rounded-md border border-[#e4ded2] bg-[#ebe6dc] px-2 py-0.5 font-medium text-[#4f5053] dark:border-[#2b2f36] dark:bg-[#23272e] dark:text-[#c8c4bc]">
                                  {q.category}
                                </span>
                                <span className="rounded-md border border-[#e4ded2] bg-[#faf8f4] px-2 py-0.5 font-medium text-[#4f5053] dark:border-[#2b2f36] dark:bg-[#1b1e23] dark:text-[#c8c4bc]">
                                  {q.tierLabel}
                                </span>
                                <span
                                  className={`rounded-md px-2 py-0.5 font-medium ${
                                    PRIORITY_STYLES[q.priority] || PRIORITY_STYLES[2]
                                  }`}
                                >
                                  {PRIORITY_LABELS[q.priority] || PRIORITY_LABELS[2]}
                                </span>
                              </div>

                              <p className="text-sm font-semibold text-[#14161a] dark:text-[#f2eee6]">
                                {q.question || q.text}
                              </p>

                              <p className="text-xs text-[#4f5053] dark:text-[#c8c4bc]">
                                <span className="font-semibold text-[#14161a] dark:text-[#f2eee6]">Why ask:</span>{' '}
                                {q.reason}
                              </p>

                              <div className="no-print space-y-2 pt-1">
                                <p className="text-xs text-[#727376] dark:text-[#8f9094]">
                                  Suggested choices (drafting aid only — does not mark Confirmed):
                                </p>
                                <div
                                  className="flex flex-wrap gap-1.5"
                                  role="group"
                                  aria-label={`Choices for ${q.category}`}
                                >
                                  {choices.map((opt) => {
                                    const isPicked = draft.selected === opt;
                                    return (
                                      <button
                                        key={opt}
                                        type="button"
                                        aria-pressed={isPicked}
                                        onClick={() => handleSelectChoice(q.pointIndex, opt)}
                                        className={`rounded-full border px-3 py-1 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-[#ff5a36] focus:ring-offset-1 focus:ring-offset-white dark:focus:ring-offset-[#14161a] ${
                                          isPicked
                                            ? 'border-[#ff5a36] bg-[#ff5a36] text-white shadow-xs'
                                            : 'border-[#e4ded2] bg-[#f2eee6] text-[#4f5053] hover:border-[#ff5a36]/50 hover:text-[#14161a] dark:border-[#2b2f36] dark:bg-[#23272e] dark:text-[#c8c4bc] dark:hover:border-[#ff5a36]/50 dark:hover:text-[#f2eee6]'
                                        }`}
                                      >
                                        {opt}
                                      </button>
                                    );
                                  })}
                                  <button
                                    type="button"
                                    aria-pressed={draft.selected === 'Something else'}
                                    onClick={() => handleSelectChoice(q.pointIndex, 'Something else')}
                                    className={`rounded-full border px-3 py-1 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-[#ff5a36] focus:ring-offset-1 focus:ring-offset-white dark:focus:ring-offset-[#14161a] ${
                                      draft.selected === 'Something else'
                                        ? 'border-[#ff5a36] bg-[#ff5a36] text-white shadow-xs'
                                        : 'border-[#e4ded2] bg-[#f2eee6] text-[#4f5053] hover:border-[#ff5a36]/50 hover:text-[#14161a] dark:border-[#2b2f36] dark:bg-[#23272e] dark:text-[#c8c4bc] dark:hover:border-[#ff5a36]/50 dark:hover:text-[#f2eee6]'
                                    }`}
                                  >
                                    Something else
                                  </button>
                                </div>

                                {draft.selected === 'Something else' && (
                                  <input
                                    type="text"
                                    value={draft.custom || ''}
                                    onChange={(e) => handleCustomChoiceText(q.pointIndex, e.target.value)}
                                    placeholder="Type another option or note for the client..."
                                    aria-label={`Custom option for ${q.category}`}
                                    className="w-full rounded-md border border-[#e4ded2] bg-[#faf8f4] px-3 py-1.5 text-xs text-[#14161a] placeholder:text-[#727376] focus:border-[#ff5a36] focus:outline-none focus:ring-2 focus:ring-[#ff5a36]/25 dark:border-[#2b2f36] dark:bg-[#1b1e23] dark:text-[#f2eee6] dark:placeholder:text-[#8f9094]"
                                  />
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ol>
                    ) : (
                      <p className="rounded-lg border border-[#e4ded2] bg-white p-3 text-sm text-[#4f5053] dark:border-[#2b2f36] dark:bg-[#14161a] dark:text-[#c8c4bc]">
                        No unclear or missing items to ask about.
                      </p>
                    )}
                  </section>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
