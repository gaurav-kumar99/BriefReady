import { MAX_REQUEST_LENGTH, STATUS } from '../constants/briefConstants.js';
import { detectNonEnglishText, getSampleReplyForRequest } from '../utils/briefHelpers.js';
import StatusBadge from './StatusBadge.jsx';

export default function ReplyUpdatePanel({
  isOpen,
  onToggleOpen,
  originalRequest,
  replyText,
  onChangeReplyText,
  onAnalyzeReply,
  replyLoading,
  replyError,
  replyAnalysis,
  onAcceptResolved,
  onDismissResolved,
  onResolveConflict,
  onAddNewPoint,
  replyHistory,
}) {
  const sampleReply = getSampleReplyForRequest(originalRequest);
  const hasNonEnglishReply = detectNonEnglishText(replyText);

  return (
    <section className="no-print border-b border-[#38240D]/15 pb-8 dark:border-[#FDFBD4]/15">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggleOpen}
        className="flex w-full items-baseline justify-between gap-2 py-1 text-left focus:outline-none focus:ring-2 focus:ring-[#C05800]"
      >
        <div>
          <h2 className="font-mono-label text-[11px] font-medium uppercase tracking-widest text-[#713600]/75 dark:text-[#FDFBD4]/60">
            06 · Client Reply
          </h2>
          <p className="mt-1 text-xs text-[#713600] dark:text-[#FDFBD4]/85">
            Paste a follow-up email to resolve open points, detect conflicts, or add new items.
          </p>
        </div>
        <span className="font-mono-label rounded-sm border border-[#38240D]/15 px-2.5 py-1 text-[11px] font-medium uppercase text-[#38240D] transition hover:bg-[#F5F1C1] dark:border-[#FDFBD4]/15 dark:text-[#FDFBD4] dark:hover:bg-[#472E12]">
          {isOpen ? 'Hide' : 'Open'}
        </span>
      </button>

      {isOpen && (
        <div className="mt-5 space-y-6 border-t border-[#38240D]/15 pt-5 dark:border-[#FDFBD4]/15">
          <form onSubmit={onAnalyzeReply} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onChangeReplyText(sampleReply.text)}
                className="rounded-sm border border-[#38240D]/15 px-2.5 py-1 text-xs font-medium text-[#713600] transition hover:border-[#C05800]/60 hover:bg-[#F5F1C1] hover:text-[#38240D] focus:outline-none focus:ring-2 focus:ring-[#C05800] dark:border-[#FDFBD4]/15 dark:text-[#FDFBD4]/85 dark:hover:border-[#C05800]/60 dark:hover:bg-[#472E12] dark:hover:text-[#FDFBD4]"
              >
                {sampleReply.label}
              </button>
              <span className="font-mono-label text-[11px] text-[#713600]/75 dark:text-[#FDFBD4]/60">
                {replyText.length} / {MAX_REQUEST_LENGTH}
              </span>
            </div>

            <textarea
              id="client-reply"
              rows={4}
              maxLength={MAX_REQUEST_LENGTH}
              value={replyText}
              onChange={(e) => onChangeReplyText(e.target.value)}
              placeholder="Paste the client's reply here..."
              aria-label="Client Follow-up Reply"
              className="w-full resize-y border-0 border-b border-[#38240D]/15 bg-transparent px-0 py-2 text-sm text-[#38240D] placeholder:text-[#713600]/65 focus:border-[#C05800] focus:outline-none dark:border-[#FDFBD4]/15 dark:text-[#FDFBD4] dark:placeholder:text-[#FDFBD4]/50"
            />

            {hasNonEnglishReply && (
              <p
                role="status"
                className="border-l-2 border-amber-600 pl-3 text-xs leading-relaxed text-[#713600] dark:border-amber-400 dark:text-[#FDFBD4]/85"
              >
                Non-English / non-ASCII script detected in reply — localization and quote-matching edge cases may occur.
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={replyLoading}
                className="rounded-sm bg-[#C05800] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#FDFBD4] transition hover:bg-[#A64B00] disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#C05800] focus:ring-offset-2 focus:ring-offset-[#FDFBD4] dark:focus:ring-offset-[#38240D]"
              >
                {replyLoading ? 'Analyzing Reply...' : 'Analyze Reply'}
              </button>
            </div>
          </form>

          {replyError && (
            <div
              role="alert"
              className="border-l-2 border-rose-600 pl-3 text-xs font-medium text-rose-800 dark:border-rose-400 dark:text-rose-300"
            >
              Error: {replyError}
            </div>
          )}

          {replyAnalysis && (
            <div className="space-y-6">
              {replyAnalysis.resolved.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-mono-label text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    Resolved Points ({replyAnalysis.resolved.length})
                  </h3>
                  <div className="divide-y divide-[#38240D]/15 border-t border-[#38240D]/15 dark:divide-[#FDFBD4]/15 dark:border-[#FDFBD4]/15">
                    {replyAnalysis.resolved.map((item) => (
                      <div key={item.id} className="space-y-2 py-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono-label text-xs font-semibold uppercase text-[#38240D] dark:text-[#FDFBD4]">
                            {item.category}
                          </span>
                          <StatusBadge label={item.quoteUnverified ? STATUS.UNCLEAR : STATUS.CONFIRMED}>
                            {item.quoteUnverified ? 'Unclear (Unverified quote)' : 'Verified in reply'}
                          </StatusBadge>
                        </div>
                        <p className="text-sm text-[#38240D] dark:text-[#FDFBD4]">{item.text}</p>
                        {item.quote && (
                          <blockquote className="border-l-2 border-emerald-600 pl-3 text-xs italic text-[#713600] dark:text-[#FDFBD4]/85">
                            &ldquo;{item.quote}&rdquo;
                          </blockquote>
                        )}
                        {item.warning && (
                          <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
                            {item.warning}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => onAcceptResolved(item)}
                            className="rounded-sm bg-emerald-700 px-3 py-1 text-xs font-semibold text-white transition hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-[#C05800]"
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => onDismissResolved(item.id)}
                            className="rounded-sm border border-[#38240D]/15 px-3 py-1 text-xs font-medium text-[#713600] transition hover:bg-[#F5F1C1] hover:text-[#38240D] focus:outline-none focus:ring-2 focus:ring-[#C05800] dark:border-[#FDFBD4]/15 dark:text-[#FDFBD4]/85 dark:hover:bg-[#472E12] dark:hover:text-[#FDFBD4]"
                          >
                            Dismiss
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {replyAnalysis.conflicts.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-mono-label text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                    Conflicts Detected ({replyAnalysis.conflicts.length})
                  </h3>
                  <div className="divide-y divide-[#38240D]/15 border-t border-[#38240D]/15 dark:divide-[#FDFBD4]/15 dark:border-[#FDFBD4]/15">
                    {replyAnalysis.conflicts.map((conflict) => (
                      <div key={conflict.id} className="space-y-3 py-4">
                        <span className="font-mono-label text-xs font-semibold uppercase text-[#38240D] dark:text-[#FDFBD4]">
                          {conflict.category}
                        </span>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div className="border-l-2 border-[#38240D]/15 pl-3 dark:border-[#FDFBD4]/15">
                            <div className="font-mono-label text-[10px] uppercase tracking-wider text-[#713600]/75 dark:text-[#FDFBD4]/60">
                              Original
                            </div>
                            <p className="mt-1 text-xs font-medium text-[#38240D] dark:text-[#FDFBD4]">
                              {conflict.originalText}
                            </p>
                            {conflict.originalQuote && (
                              <p className="mt-1 text-xs italic text-[#713600] dark:text-[#FDFBD4]/85">
                                &ldquo;{conflict.originalQuote}&rdquo;
                              </p>
                            )}
                          </div>
                          <div className="border-l-2 border-[#C05800] pl-3">
                            <div className="font-mono-label text-[10px] uppercase tracking-wider text-[#C05800]">
                              Client Reply
                            </div>
                            <p className="mt-1 text-xs font-medium text-[#38240D] dark:text-[#FDFBD4]">
                              {conflict.replyText}
                            </p>
                            {conflict.replyQuote && (
                              <p className="mt-1 text-xs italic text-[#713600] dark:text-[#FDFBD4]/85">
                                &ldquo;{conflict.replyQuote}&rdquo;
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => onResolveConflict(conflict, 'original')}
                            className="rounded-sm border border-[#38240D]/15 px-3 py-1 text-xs font-semibold text-[#38240D] transition hover:bg-[#F5F1C1] focus:outline-none focus:ring-2 focus:ring-[#C05800] dark:border-[#FDFBD4]/15 dark:text-[#FDFBD4] dark:hover:bg-[#472E12]"
                          >
                            Keep Original
                          </button>
                          <button
                            type="button"
                            onClick={() => onResolveConflict(conflict, 'reply')}
                            className="rounded-sm bg-[#C05800] px-3 py-1 text-xs font-semibold text-[#FDFBD4] transition hover:bg-[#A64B00] focus:outline-none focus:ring-2 focus:ring-[#C05800]"
                          >
                            Use Client Reply
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {replyAnalysis.newPoints.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-mono-label text-[11px] font-semibold uppercase tracking-wider text-[#C05800]">
                    New Points in Reply ({replyAnalysis.newPoints.length})
                  </h3>
                  <div className="divide-y divide-[#38240D]/15 border-t border-[#38240D]/15 dark:divide-[#FDFBD4]/15 dark:border-[#FDFBD4]/15">
                    {replyAnalysis.newPoints.map((item) => (
                      <div key={item.id} className="space-y-2 py-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono-label text-xs font-semibold uppercase text-[#38240D] dark:text-[#FDFBD4]">
                            {item.category}
                          </span>
                          {item.quoteUnverified && (
                            <StatusBadge label={STATUS.UNCLEAR}>Unverified quote</StatusBadge>
                          )}
                        </div>
                        <p className="text-sm text-[#38240D] dark:text-[#FDFBD4]">{item.text}</p>
                        {item.quote && (
                          <blockquote className="border-l-2 border-[#C05800] pl-3 text-xs italic text-[#713600] dark:text-[#FDFBD4]/85">
                            &ldquo;{item.quote}&rdquo;
                          </blockquote>
                        )}
                        {item.warning && (
                          <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
                            {item.warning}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            disabled={item.quoteUnverified}
                            title={item.quoteUnverified ? 'Unverified quotes cannot be added as Confirmed' : undefined}
                            onClick={() => onAddNewPoint(item, STATUS.CONFIRMED)}
                            className="rounded-sm bg-emerald-700 px-3 py-1 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-[#C05800]"
                          >
                            Add as Confirmed
                          </button>
                          <button
                            type="button"
                            onClick={() => onAddNewPoint(item, STATUS.UNCLEAR)}
                            className="rounded-sm border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-[#C05800] dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-900/60"
                          >
                            Add as Unclear
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {replyAnalysis.resolved.length === 0 &&
                replyAnalysis.conflicts.length === 0 &&
                replyAnalysis.newPoints.length === 0 && (
                  <p className="text-xs italic text-[#713600]/75 dark:text-[#FDFBD4]/60">
                    No pending reply updates left to review.
                  </p>
                )}
            </div>
          )}

          {replyHistory.length > 0 && (
            <div className="space-y-1 border-t border-[#38240D]/15 pt-3 dark:border-[#FDFBD4]/15">
              <div className="font-mono-label text-[10px] font-semibold uppercase tracking-wider text-[#713600]/75 dark:text-[#FDFBD4]/60">
                Reply Update History
              </div>
              <ul className="space-y-1 text-xs text-[#713600] dark:text-[#FDFBD4]/85">
                {replyHistory.slice(0, 5).map((entry, idx) => (
                  <li key={`${entry.at}-${idx}`}>
                    <span className="font-medium text-[#38240D] dark:text-[#FDFBD4]">
                      {entry.action}
                    </span>{' '}
                    <span className="font-mono-label text-[11px] text-[#713600]/75 dark:text-[#FDFBD4]/60">
                      ({entry.at})
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
