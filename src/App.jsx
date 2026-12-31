import { useEffect, useState } from 'react';

const MAX_REQUEST_LENGTH = 5000;
const STORAGE_KEY = 'briefready_state_v1';

const LABEL_STYLES = {
  Confirmed: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  Unclear: 'bg-amber-50 text-amber-700 border border-amber-200',
  Missing: 'bg-rose-50 text-rose-700 border border-rose-200',
};

const PRIORITY_LABELS = {
  1: 'Priority 1 (High)',
  2: 'Priority 2 (Medium)',
  3: 'Priority 3 (Low)',
};

const PRIORITY_STYLES = {
  1: 'bg-rose-50 text-rose-700 border border-rose-200',
  2: 'bg-amber-50 text-amber-700 border border-amber-200',
  3: 'bg-slate-100 text-slate-700 border border-slate-200',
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
      <mark className="rounded bg-amber-200/90 px-1 py-0.5 font-medium text-slate-900 ring-1 ring-amber-300">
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

export default function App() {
  const [saved] = useState(() => loadSavedState());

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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedTarget, setCopiedTarget] = useState('');
  const [activeTab, setActiveTab] = useState('all');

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
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [requestText, analyzedRequest, points, briefLines, checkedDeliverables, questionDrafts, usedModel]);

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
      setUsedModel(data.model || '');
    } catch (err) {
      setError(err.message || 'Unable to reach the analysis service. Please try again.');
    } finally {
      setLoading(false);
    }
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

  const counts = points.reduce(
    (acc, p) => {
      acc[p.label] = (acc[p.label] || 0) + 1;
      return acc;
    },
    { Confirmed: 0, Unclear: 0, Missing: 0 }
  );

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
    <div className="min-h-screen overflow-x-hidden bg-[#F8FAFC] text-slate-900">
      {/* Top SaaS Header Bar */}
      <header className="border-b border-[#E2E8F0] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3 sm:items-center">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white shadow-xs">
              BR
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                BriefReady
              </h1>
              <p className="text-xs text-slate-600 sm:text-sm">
                Turn vague client requests into verified briefs
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-800">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600" aria-hidden="true" />
              Privacy: No names, phone numbers, or passwords — text is sent to Gemini
            </span>

            {(requestText || points.length > 0) && (
              <button
                type="button"
                onClick={handleClear}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2"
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
          <div className="min-w-0 space-y-5 lg:sticky lg:top-6 lg:col-span-5">
            <form
              onSubmit={handleAnalyze}
              className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="project-request" className="text-sm font-semibold text-slate-900">
                  Client Project Request
                </label>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    isNearLimit
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                  aria-live="polite"
                >
                  {requestText.length} / {MAX_REQUEST_LENGTH}
                </span>
              </div>

              <textarea
                id="project-request"
                rows={8}
                maxLength={MAX_REQUEST_LENGTH}
                value={requestText}
                onChange={(e) => {
                  setRequestText(e.target.value);
                  setSelectedPointIndex(null);
                  if (error) setError('');
                }}
                placeholder="Paste the client's email, message, or project brief here..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-slate-500">
                  {usedModel ? `Model: ${usedModel}` : 'Ready to analyze'}
                </span>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleClear}
                    disabled={loading || (!requestText && points.length === 0)}
                    className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2"
                  >
                    Clear
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2"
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
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 shadow-xs"
              >
                Error: {error}
              </div>
            )}

            {/* Highlighted Quote Viewer */}
            {analyzedRequest && (
              <section
                aria-label="Highlighted quote in original request"
                className={`space-y-2.5 rounded-xl border p-4 shadow-sm transition ${
                  selectedPoint
                    ? 'border-indigo-200 bg-indigo-50/40'
                    : 'border-[#E2E8F0] bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                    {selectedPoint
                      ? `Quote Highlight — ${selectedPoint.category}`
                      : 'Quote Viewer'}
                  </h2>
                  {selectedPoint && (
                    <button
                      type="button"
                      onClick={() => setSelectedPointIndex(null)}
                      className="rounded-md px-2 py-1 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    >
                      Clear highlight
                    </button>
                  )}
                </div>

                {selectedPoint ? (
                  selectedPoint.quote ? (
                    <p className="whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-white p-3.5 text-sm leading-relaxed text-slate-800">
                      {renderHighlightedRequest(analyzedRequest, selectedPoint.quote)}
                    </p>
                  ) : (
                    <p className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600">
                      No matching verbatim quote in the original request for this point.
                    </p>
                  )
                ) : (
                  <p className="text-xs text-slate-500">
                    Click any point on the right to highlight its exact quote in the original request.
                  </p>
                )}
              </section>
            )}
          </div>

          {/* Right Column: Results Workspace */}
          <div className="min-w-0 space-y-5 lg:col-span-7">
            {points.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-xs">
                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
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
                <h2 className="text-base font-semibold text-slate-900">No brief analyzed yet</h2>
                <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
                  Paste a client request on the left and click <span className="font-medium text-indigo-700">Analyze</span> to generate verified points, a deliverables checklist, an editable brief, and ranked client questions.
                </p>
              </div>
            ) : (
              <>
                {/* (a) Summary Counts Bar + Section Tabs */}
                <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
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
                    <span className="text-xs font-medium text-slate-500">
                      {points.length} total points
                    </span>
                  </div>

                  <div
                    className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-3"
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
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-1 ${
                            isActive
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* (b) Labelled Points */}
                {showSection('points') && (
                  <section className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base font-semibold text-slate-900">Labelled Points</h2>
                        <p className="text-xs text-slate-600">
                          Click any point to highlight its quote in the original request.
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {points.map((point, index) => {
                        const isSelected = selectedPointIndex === index;
                        return (
                          <button
                            key={`${point.category}-${index}`}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setSelectedPointIndex(isSelected ? null : index)}
                            className={`group w-full space-y-2.5 rounded-xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 ${
                              isSelected
                                ? 'border-indigo-600 bg-indigo-50/30 shadow-sm ring-1 ring-indigo-600'
                                : 'border-[#E2E8F0] bg-white hover:border-indigo-300 hover:bg-slate-50/50 hover:shadow-xs'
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
                                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                                  {point.category}
                                </span>
                                {point.quoteUnverified && (
                                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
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

                            <p className="text-sm font-medium text-slate-900">{point.text}</p>

                            {point.quote && (
                              <blockquote className="border-l-2 border-indigo-300 pl-3 text-xs italic text-slate-600">
                                &ldquo;{point.quote}&rdquo;
                              </blockquote>
                            )}

                            <div className="flex items-center justify-between gap-2 pt-0.5 text-xs text-slate-500">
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
                  <section className="space-y-3.5 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base font-semibold text-slate-900">Deliverables Checklist</h2>
                        <p className="text-xs text-slate-600">
                          Built strictly from Confirmed points in the client&apos;s request.
                        </p>
                      </div>
                      {confirmedDeliverables.length > 0 && (
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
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
                                  ? 'border-emerald-200 bg-emerald-50/40'
                                  : 'border-[#E2E8F0] bg-slate-50/60 hover:bg-slate-50'
                              }`}
                            >
                              <input
                                id={key}
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleToggleDeliverable(key)}
                                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-2 focus:ring-indigo-600"
                              />
                              <label htmlFor={key} className="flex-1 cursor-pointer text-sm text-slate-800">
                                <span className="font-semibold text-slate-900">{item.category}:</span>{' '}
                                <span className={checked ? 'line-through text-slate-500' : ''}>
                                  {item.text}
                                </span>
                                {checked && (
                                  <span className="ml-2 inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                                    Done
                                  </span>
                                )}
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
                        No confirmed deliverables yet.
                      </p>
                    )}
                  </section>
                )}

                {/* (d) Editable Brief */}
                {showSection('brief') && (
                  <section className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-semibold text-slate-900">Editable Brief</h2>
                        <p className="text-xs text-slate-600">
                          Uses Confirmed points only; unconfirmed fields show &ldquo;To be confirmed&rdquo;.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleCopyBrief}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2"
                        >
                          {copiedTarget === 'brief' ? 'Copied!' : 'Copy brief'}
                        </button>
                        <button
                          type="button"
                          onClick={handleAddBriefLine}
                          className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 border border-indigo-200 transition hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2"
                        >
                          + Add line
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {briefLines.map((line) => (
                        <div
                          key={line.id}
                          className="flex flex-col gap-2 rounded-lg border border-[#E2E8F0] bg-slate-50/70 p-3 sm:flex-row sm:items-center"
                        >
                          <input
                            type="text"
                            value={line.category}
                            onChange={(e) => handleBriefChange(line.id, 'category', e.target.value)}
                            aria-label="Brief field category"
                            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 transition focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 sm:w-40"
                          />
                          <input
                            type="text"
                            value={line.text}
                            onChange={(e) => handleBriefChange(line.id, 'text', e.target.value)}
                            placeholder="Enter requirement..."
                            aria-label="Brief field value"
                            className={`min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm transition focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 ${
                              line.text === 'To be confirmed' ? 'italic text-slate-500' : 'text-slate-900'
                            }`}
                          />
                          <div className="flex items-center justify-end gap-2">
                            {line.edited && (
                              <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                                Edited
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteBriefLine(line.id)}
                              className="rounded-md px-2.5 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                      {briefLines.length === 0 && (
                        <p className="text-xs text-slate-600">
                          No lines in the brief. Click &ldquo;+ Add line&rdquo; to add one.
                        </p>
                      )}
                    </div>
                  </section>
                )}

                {/* (e) Ranked Client Questions */}
                {showSection('questions') && (
                  <section className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-semibold text-slate-900">Ranked Client Questions</h2>
                        <p className="text-xs text-slate-600">
                          Ordered by impact: 1) Changes what will be built, 2) Date and effort, 3) Look and details.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyQuestions}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2"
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
                              className="space-y-2.5 rounded-xl border border-[#E2E8F0] bg-slate-50/70 p-4"
                            >
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                                  {rankIdx + 1}
                                </span>
                                <span
                                  className={`rounded-full px-2.5 py-0.5 font-semibold ${
                                    LABEL_STYLES[q.label] || LABEL_STYLES.Unclear
                                  }`}
                                >
                                  {q.label}
                                </span>
                                <span className="rounded-md bg-slate-200/80 px-2 py-0.5 font-medium text-slate-800">
                                  {q.category}
                                </span>
                                <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-medium text-slate-700">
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

                              <p className="text-sm font-semibold text-slate-900">
                                {q.question || q.text}
                              </p>

                              <p className="text-xs text-slate-600">
                                <span className="font-semibold text-slate-800">Why ask:</span> {q.reason}
                              </p>

                              <div className="space-y-2 pt-1">
                                <p className="text-xs text-slate-500">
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
                                        className={`rounded-full border px-3 py-1 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-1 ${
                                          isPicked
                                            ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                                            : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40'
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
                                    className={`rounded-full border px-3 py-1 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-1 ${
                                      draft.selected === 'Something else'
                                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                                        : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40'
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
                                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                                  />
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ol>
                    ) : (
                      <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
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
