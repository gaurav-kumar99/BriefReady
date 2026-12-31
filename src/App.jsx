import { useState } from 'react';

const LABEL_STYLES = {
  Confirmed: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Unclear: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  Missing: 'bg-rose-50 text-rose-700 ring-rose-600/20',
};

const PRIORITY_STYLES = {
  1: 'bg-rose-100 text-rose-800',
  2: 'bg-amber-100 text-amber-800',
  3: 'bg-slate-100 text-slate-700',
};

const CORE_BRIEF_FIELDS = [
  { category: 'Deliverable', aliases: ['deliverable', 'deliverables', 'final output', 'end product'] },
  { category: 'Pages or items', aliases: ['pages or items', 'pages', 'screens', 'sections', 'items', 'views', 'sitemap'] },
  { category: 'Features', aliases: ['features', 'feature', 'functionality', 'capabilities', 'scope'] },
  { category: 'Content provider', aliases: ['content provider', 'content', 'copy', 'copywriting', 'assets', 'images'] },
  { category: 'Deadline', aliases: ['deadline', 'timeline', 'due date', 'launch date', 'schedule', 'timeframe'] },
  { category: 'Definition of done', aliases: ['definition of done', 'acceptance criteria', 'success criteria', 'sign-off', 'sign off', 'completion'] },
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
      <mark className="rounded bg-amber-200 px-0.5 font-medium text-slate-900">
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

export default function App() {
  const [requestText, setRequestText] = useState('');
  const [analyzedRequest, setAnalyzedRequest] = useState('');
  const [points, setPoints] = useState([]);
  const [selectedPointIndex, setSelectedPointIndex] = useState(null);
  const [briefLines, setBriefLines] = useState([]);
  const [usedModel, setUsedModel] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleAnalyze(e) {
    e.preventDefault();
    const trimmed = requestText.trim();
    if (!trimmed) {
      setError('Please enter a client project request first.');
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

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }

      const nextPoints = Array.isArray(data.points) ? data.points : [];
      setAnalyzedRequest(trimmed);
      setPoints(nextPoints);
      setBriefLines(buildInitialBriefLines(nextPoints));
      setUsedModel(data.model || '');
    } catch (err) {
      setError(err.message || 'Something went wrong while analyzing.');
    } finally {
      setLoading(false);
    }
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

  const counts = points.reduce(
    (acc, p) => {
      acc[p.label] = (acc[p.label] || 0) + 1;
      return acc;
    },
    { Confirmed: 0, Unclear: 0, Missing: 0 }
  );

  const selectedPoint =
    selectedPointIndex !== null ? points[selectedPointIndex] || null : null;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <main className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">BriefReady</h1>
          <p className="text-sm text-slate-600">
            Paste a client&apos;s project request to surface confirmed requirements, unclear wording, and missing details.
          </p>
        </header>

        <form onSubmit={handleAnalyze} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <label htmlFor="project-request" className="block text-sm font-medium text-slate-700">
            Client Project Request
          </label>
          <textarea
            id="project-request"
            rows={6}
            value={requestText}
            onChange={(e) => {
              setRequestText(e.target.value);
              setSelectedPointIndex(null);
            }}
            placeholder="Paste the client's email, message, or project brief here..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          />
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-slate-500">
              {usedModel ? `Model: ${usedModel}` : 'Powered by Gemini API'}
            </span>
            <button
              type="submit"
              disabled={loading || !requestText.trim()}
              className="inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Analyzing...' : 'Analyze'}
            </button>
          </div>
        </form>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {selectedPoint && analyzedRequest && (
          <section className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/50 p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                Quote Highlight in Request — {selectedPoint.category}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedPointIndex(null)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Clear
              </button>
            </div>
            {selectedPoint.quote ? (
              <p className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-3 text-sm leading-relaxed text-slate-800">
                {renderHighlightedRequest(analyzedRequest, selectedPoint.quote)}
              </p>
            ) : (
              <p className="text-xs text-slate-600">
                No matching quote in the original request for this point.
              </p>
            )}
          </section>
        )}

        {points.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                  Confirmed: {counts.Confirmed}
                </span>
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-700 ring-1 ring-inset ring-amber-600/20">
                  Unclear: {counts.Unclear}
                </span>
                <span className="rounded-full bg-rose-50 px-2.5 py-1 text-rose-700 ring-1 ring-inset ring-rose-600/20">
                  Missing: {counts.Missing}
                </span>
              </div>
              <span className="text-xs text-slate-500">Click a point to highlight its quote</span>
            </div>

            <div className="space-y-3">
              {points.map((point, index) => {
                const isSelected = selectedPointIndex === index;
                return (
                  <article
                    key={`${point.category}-${index}`}
                    onClick={() => setSelectedPointIndex(isSelected ? null : index)}
                    className={`cursor-pointer space-y-2.5 rounded-xl border bg-white p-4 shadow-xs transition ${
                      isSelected
                        ? 'border-slate-900 ring-2 ring-slate-900/15'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${
                            LABEL_STYLES[point.label] || LABEL_STYLES.Unclear
                          }`}
                        >
                          {point.label}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                          {point.category}
                        </span>
                        {point.quoteUnverified && (
                          <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                            Unverified quote — please check
                          </span>
                        )}
                      </div>
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                          PRIORITY_STYLES[point.priority] || PRIORITY_STYLES[2]
                        }`}
                      >
                        P{point.priority}
                      </span>
                    </div>

                    <p className="text-sm font-medium text-slate-900">{point.text}</p>

                    {point.quote && (
                      <blockquote className="border-l-2 border-slate-300 pl-3 text-xs italic text-slate-600">
                        &ldquo;{point.quote}&rdquo;
                      </blockquote>
                    )}

                    {point.question && (
                      <p className="text-sm text-slate-700">
                        <span className="font-medium text-slate-900">Question:</span> {point.question}
                      </p>
                    )}

                    {point.options?.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-xs font-medium text-slate-500">Options:</span>
                        {point.options.map((opt, optIdx) => (
                          <span
                            key={optIdx}
                            className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs text-slate-700"
                          >
                            {opt}
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {points.length > 0 && (
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Editable Brief</h2>
                <p className="text-xs text-slate-500">
                  Built from Confirmed points only; unconfirmed fields are marked &ldquo;To be confirmed&rdquo;.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddBriefLine}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              >
                + Add line
              </button>
            </div>

            <div className="space-y-2.5">
              {briefLines.map((line) => (
                <div
                  key={line.id}
                  className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50/60 p-3 sm:flex-row sm:items-center"
                >
                  <input
                    type="text"
                    value={line.category}
                    onChange={(e) => handleBriefChange(line.id, 'category', e.target.value)}
                    aria-label="Brief field category"
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-slate-900 focus:outline-none sm:w-40"
                  />
                  <input
                    type="text"
                    value={line.text}
                    onChange={(e) => handleBriefChange(line.id, 'text', e.target.value)}
                    placeholder="Enter requirement..."
                    aria-label="Brief field value"
                    className={`flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-slate-900 focus:outline-none ${
                      line.text === 'To be confirmed' ? 'italic text-slate-400' : 'text-slate-900'
                    }`}
                  />
                  <div className="flex items-center justify-end gap-2">
                    {line.edited && (
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
                        Edited
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteBriefLine(line.id)}
                      className="rounded-md px-2 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
              {briefLines.length === 0 && (
                <p className="text-xs text-slate-500">
                  No lines in the brief. Click &ldquo;+ Add line&rdquo; to add one.
                </p>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
