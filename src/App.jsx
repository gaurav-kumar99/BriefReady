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

export default function App() {
  const [requestText, setRequestText] = useState('');
  const [points, setPoints] = useState([]);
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

      setPoints(Array.isArray(data.points) ? data.points : []);
      setUsedModel(data.model || '');
    } catch (err) {
      setError(err.message || 'Something went wrong while analyzing.');
    } finally {
      setLoading(false);
    }
  }

  const counts = points.reduce(
    (acc, p) => {
      acc[p.label] = (acc[p.label] || 0) + 1;
      return acc;
    },
    { Confirmed: 0, Unclear: 0, Missing: 0 }
  );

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
            onChange={(e) => setRequestText(e.target.value)}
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

        {points.length > 0 && (
          <section className="space-y-4">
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

            <div className="space-y-3">
              {points.map((point, index) => (
                <article
                  key={`${point.category}-${index}`}
                  className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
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
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
