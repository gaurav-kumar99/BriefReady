import { MAX_REQUEST_LENGTH, SAMPLE_REQUESTS } from '../constants/briefConstants.js';
import { findQuoteMatch } from '../utils/briefHelpers.js';

function HighlightedText({ text, quote }) {
  const match = findQuoteMatch(text, quote);
  if (!match) return text;
  return (
    <>
      {text.slice(0, match.start)}
      <mark className="rounded-sm bg-[#C05800]/20 px-1 py-0.5 font-medium text-[#38240D] ring-1 ring-[#C05800]/50 dark:bg-[#C05800]/40 dark:text-[#FDFBD4]">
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
    <div className="no-print min-w-0 space-y-8 lg:sticky lg:top-8 lg:col-span-5 lg:border-r lg:border-[#38240D]/15 lg:pr-8 dark:lg:border-[#FDFBD4]/15">
      <form onSubmit={onAnalyze} className="space-y-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono-label mr-1 text-[11px] uppercase tracking-wider text-[#713600]/75 dark:text-[#FDFBD4]/60">
            Samples:
          </span>
          {SAMPLE_REQUESTS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => onSelectSample(sample.text)}
              className="rounded-sm border border-[#38240D]/15 px-2.5 py-1 text-xs font-medium text-[#713600] transition hover:border-[#C05800]/60 hover:bg-[#F5F1C1] hover:text-[#38240D] focus:outline-none focus:ring-2 focus:ring-[#C05800] dark:border-[#FDFBD4]/15 dark:text-[#FDFBD4]/85 dark:hover:border-[#C05800]/60 dark:hover:bg-[#472E12] dark:hover:text-[#FDFBD4]"
            >
              {sample.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#38240D]/15 pb-2 dark:border-[#FDFBD4]/15">
          <label
            htmlFor="project-request"
            className="font-mono-label text-[11px] font-medium uppercase tracking-widest text-[#713600] dark:text-[#FDFBD4]/85"
          >
            Original Request
          </label>
          <span
            className={`font-mono-label text-[11px] ${
              isNearLimit
                ? 'font-semibold text-[#C05800]'
                : 'text-[#713600]/75 dark:text-[#FDFBD4]/60'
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
          className="w-full resize-y border-0 border-b border-[#38240D]/15 bg-transparent px-0 py-2 text-sm leading-relaxed text-[#38240D] placeholder:text-[#713600]/65 transition focus:border-[#C05800] focus:outline-none dark:border-[#FDFBD4]/15 dark:text-[#FDFBD4] dark:placeholder:text-[#FDFBD4]/50"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="font-mono-label text-[11px] text-[#713600]/75 dark:text-[#FDFBD4]/60">
            {usedModel ? `MODEL: ${usedModel}` : 'READY'}
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClear}
              disabled={loading || !hasWork}
              className="rounded-sm border border-[#38240D]/15 px-3.5 py-2 text-xs font-medium text-[#713600] transition hover:bg-[#F5F1C1] hover:text-[#38240D] disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-[#C05800] dark:border-[#FDFBD4]/15 dark:text-[#FDFBD4]/85 dark:hover:bg-[#472E12] dark:hover:text-[#FDFBD4]"
            >
              Clear
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-sm bg-[#C05800] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#FDFBD4] transition hover:bg-[#A64B00] disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#C05800] focus:ring-offset-2 focus:ring-offset-[#FDFBD4] dark:focus:ring-offset-[#38240D]"
            >
              {loading && (
                <svg
                  className="h-3.5 w-3.5 animate-spin text-[#FDFBD4]"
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
          className="border-l-2 border-rose-700 pl-3 text-sm font-medium text-rose-800 dark:border-rose-400 dark:text-rose-300"
        >
          Error: {error}
        </div>
      )}

      {analyzedRequest && (
        <section
          ref={quoteViewerRef}
          aria-label="Highlighted quote in original request"
          className="space-y-2.5 border-t border-[#38240D]/15 pt-6 dark:border-[#FDFBD4]/15"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-mono-label text-[11px] font-medium uppercase tracking-widest text-[#713600] dark:text-[#FDFBD4]/85">
              {selectedPoint ? `Quote Highlight · ${selectedPoint.category}` : 'Quote Viewer'}
            </h2>
            {selectedPoint && (
              <button
                type="button"
                onClick={onClearHighlight}
                className="font-mono-label rounded-sm px-2 py-0.5 text-[11px] font-medium text-[#C05800] transition hover:bg-[#F5F1C1] focus:outline-none focus:ring-2 focus:ring-[#C05800] dark:hover:bg-[#472E12]"
              >
                Clear highlight
              </button>
            )}
          </div>

          {selectedPoint ? (
            selectedPoint.quote ? (
              <p className="whitespace-pre-wrap break-words border-l-2 border-[#C05800] pl-3.5 text-sm leading-relaxed text-[#38240D] dark:text-[#FDFBD4]">
                <HighlightedText text={analyzedRequest} quote={selectedPoint.quote} />
              </p>
            ) : (
              <p className="text-xs italic text-[#713600]/75 dark:text-[#FDFBD4]/60">
                No matching verbatim quote in the original request for this point.
              </p>
            )
          ) : (
            <p className="text-xs text-[#713600]/75 dark:text-[#FDFBD4]/60">
              Select any point on the right to highlight its exact quote here.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
