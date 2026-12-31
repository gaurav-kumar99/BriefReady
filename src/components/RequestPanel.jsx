import { MAX_REQUEST_LENGTH, SAMPLE_REQUESTS } from '../constants/briefConstants.js';
import { findQuoteMatch } from '../utils/briefHelpers.js';

function HighlightedText({ text, quote }) {
  const match = findQuoteMatch(text, quote);
  if (!match) return text;
  return (
    <>
      {text.slice(0, match.start)}
      <mark className="rounded-sm bg-[#ff5a36]/20 px-1 py-0.5 font-medium text-[#14161a] ring-1 ring-[#ff5a36]/50 dark:bg-[#ff5a36]/30 dark:text-[#f2eee6]">
        {text.slice(match.start, match.end)}
      </mark>
      {text.slice(match.end)}
    </>
  );
}

export default function RequestPanel({
  requestText,
  onChangeRequest,
  onSelectSample,
  onAnalyze,
  onClear,
  hasWork,
  loading,
  usedModel,
  error,
  analyzedRequest,
  selectedPoint,
  onClearHighlight,
  quoteViewerRef,
}) {
  const isNearLimit = requestText.length >= MAX_REQUEST_LENGTH - 200;

  return (
    <div className="no-print min-w-0 space-y-8 lg:sticky lg:top-8 lg:col-span-5 lg:border-r lg:border-[#e4ded2] lg:pr-8 dark:lg:border-[#2b2f36]">
      <form onSubmit={onAnalyze} className="space-y-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono-label mr-1 text-[11px] uppercase tracking-wider text-[#727376] dark:text-[#8f9094]">
            Samples:
          </span>
          {SAMPLE_REQUESTS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => onSelectSample(sample.text)}
              className="rounded-sm border border-[#e4ded2] px-2.5 py-1 text-xs font-medium text-[#4f5053] transition hover:border-[#ff5a36]/60 hover:bg-[#e8e2d6] hover:text-[#14161a] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] dark:border-[#2b2f36] dark:text-[#c8c4bc] dark:hover:border-[#ff5a36]/60 dark:hover:bg-[#1c1f25] dark:hover:text-[#f2eee6]"
            >
              {sample.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#e4ded2] pb-2 dark:border-[#2b2f36]">
          <label
            htmlFor="project-request"
            className="font-mono-label text-[11px] font-medium uppercase tracking-widest text-[#4f5053] dark:text-[#c8c4bc]"
          >
            Original Request
          </label>
          <span
            className={`font-mono-label text-[11px] ${
              isNearLimit
                ? 'font-semibold text-[#ff5a36]'
                : 'text-[#727376] dark:text-[#8f9094]'
            }`}
            aria-live="polite"
          >
            {requestText.length} / {MAX_REQUEST_LENGTH}
          </span>
        </div>

        <textarea
          id="project-request"
          rows={9}
          maxLength={MAX_REQUEST_LENGTH}
          value={requestText}
          onChange={(e) => onChangeRequest(e.target.value)}
          placeholder="Paste the client's email, message, or project brief here..."
          className="w-full resize-y border-0 border-b border-[#e4ded2] bg-transparent px-0 py-2 text-sm leading-relaxed text-[#14161a] placeholder:text-[#727376] transition focus:border-[#ff5a36] focus:outline-none dark:border-[#2b2f36] dark:text-[#f2eee6] dark:placeholder:text-[#8f9094]"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="font-mono-label text-[11px] text-[#727376] dark:text-[#8f9094]">
            {usedModel ? `MODEL: ${usedModel}` : 'READY'}
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClear}
              disabled={loading || !hasWork}
              className="rounded-sm border border-[#e4ded2] px-3.5 py-2 text-xs font-medium text-[#4f5053] transition hover:bg-[#e8e2d6] hover:text-[#14161a] disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-[#ff5a36] dark:border-[#2b2f36] dark:text-[#c8c4bc] dark:hover:bg-[#1c1f25] dark:hover:text-[#f2eee6]"
            >
              Clear
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-sm bg-[#ff5a36] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#e84b29] disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#ff5a36] focus:ring-offset-2 focus:ring-offset-[#f2eee6] dark:focus:ring-offset-[#14161a]"
            >
              {loading && (
                <svg
                  className="h-3.5 w-3.5 animate-spin text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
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
          className="border-l-2 border-rose-600 pl-3 text-sm font-medium text-rose-800 dark:border-rose-400 dark:text-rose-300"
        >
          Error: {error}
        </div>
      )}

      {analyzedRequest && (
        <section
          ref={quoteViewerRef}
          aria-label="Highlighted quote in original request"
          className="space-y-2.5 border-t border-[#e4ded2] pt-6 dark:border-[#2b2f36]"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-mono-label text-[11px] font-medium uppercase tracking-widest text-[#4f5053] dark:text-[#c8c4bc]">
              {selectedPoint ? `Quote Highlight · ${selectedPoint.category}` : 'Quote Viewer'}
            </h2>
            {selectedPoint && (
              <button
                type="button"
                onClick={onClearHighlight}
                className="font-mono-label rounded-sm px-2 py-0.5 text-[11px] font-medium text-[#ff5a36] transition hover:bg-[#e8e2d6] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] dark:hover:bg-[#1c1f25]"
              >
                Clear highlight
              </button>
            )}
          </div>

          {selectedPoint ? (
            selectedPoint.quote ? (
              <p className="whitespace-pre-wrap break-words border-l-2 border-[#ff5a36] pl-3.5 text-sm leading-relaxed text-[#14161a] dark:text-[#f2eee6]">
                <HighlightedText text={analyzedRequest} quote={selectedPoint.quote} />
              </p>
            ) : (
              <p className="text-xs italic text-[#727376] dark:text-[#8f9094]">
                No matching verbatim quote in the original request for this point.
              </p>
            )
          ) : (
            <p className="text-xs text-[#727376] dark:text-[#8f9094]">
              Select any point on the right to highlight its exact quote here.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
