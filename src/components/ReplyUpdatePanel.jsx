import { MAX_REQUEST_LENGTH, STATUS } from '../constants/briefConstants.js';
import { getSampleReplyForRequest } from '../utils/briefHelpers.js';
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

  return (
    <section className="no-print border-b border-[#e4ded2] pb-8 dark:border-[#2b2f36]">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggleOpen}
        className="flex w-full items-baseline justify-between gap-2 py-1 text-left focus:outline-none focus:ring-2 focus:ring-[#ff5a36]"
      >
        <div>
          <h2 className="font-mono-label text-[11px] font-medium uppercase tracking-widest text-[#727376] dark:text-[#8f9094]">
            06 · Client Reply
          </h2>
          <p className="mt-1 text-xs text-[#4f5053] dark:text-[#c8c4bc]">
            Paste a follow-up email to resolve open points, detect conflicts, or add new items.
          </p>
        </div>
        <span className="font-mono-label rounded-sm border border-[#e4ded2] px-2.5 py-1 text-[11px] font-medium uppercase text-[#14161a] transition hover:bg-[#e8e2d6] dark:border-[#2b2f36] dark:text-[#f2eee6] dark:hover:bg-[#1c1f25]">
          {isOpen ? 'Hide' : 'Open'}
        </span>
      </button>

      {isOpen && (
        <div className="mt-5 space-y-6 border-t border-[#e4ded2] pt-5 dark:border-[#2b2f36]">
          <form onSubmit={onAnalyzeReply} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onChangeReplyText(sampleReply.text)}
                className="rounded-sm border border-[#e4ded2] px-2.5 py-1 text-xs font-medium text-[#4f5053] transition hover:border-[#ff5a36]/60 hover:bg-[#e8e2d6] hover:text-[#14161a] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] dark:border-[#2b2f36] dark:text-[#c8c4bc] dark:hover:border-[#ff5a36]/60 dark:hover:bg-[#1c1f25] dark:hover:text-[#f2eee6]"
              >
                {sampleReply.label}
              </button>
              <span className="font-mono-label text-[11px] text-[#727376] dark:text-[#8f9094]">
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
              className="w-full resize-y border-0 border-b border-[#e4ded2] bg-transparent px-0 py-2 text-sm text-[#14161a] placeholder:text-[#727376] focus:border-[#ff5a36] focus:outline-none dark:border-[#2b2f36] dark:text-[#f2eee6] dark:placeholder:text-[#8f9094]"
            />

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={replyLoading}
                className="rounded-sm bg-[#ff5a36] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#e84b29] disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#ff5a36] focus:ring-offset-2 focus:ring-offset-[#f2eee6] dark:focus:ring-offset-[#14161a]"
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
                  <div className="divide-y divide-[#e4ded2] border-t border-[#e4ded2] dark:divide-[#2b2f36] dark:border-[#2b2f36]">
                    {replyAnalysis.resolved.map((item) => (
                      <div key={item.id} className="space-y-2 py-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono-label text-xs font-semibold uppercase text-[#14161a] dark:text-[#f2eee6]">
                            {item.category}
                          </span>
                          <StatusBadge label={item.quoteUnverified ? STATUS.UNCLEAR : STATUS.CONFIRMED}>
                            {item.quoteUnverified ? 'Unclear (Unverified quote)' : 'Verified in reply'}
                          </StatusBadge>
                        </div>
                        <p className="text-sm text-[#14161a] dark:text-[#f2eee6]">{item.text}</p>
                        {item.quote && (
                          <blockquote className="border-l-2 border-emerald-600 pl-3 text-xs italic text-[#4f5053] dark:text-[#c8c4bc]">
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
                            className="rounded-sm bg-emerald-700 px-3 py-1 text-xs font-semibold text-white transition hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-[#ff5a36]"
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => onDismissResolved(item.id)}
                            className="rounded-sm border border-[#e4ded2] px-3 py-1 text-xs font-medium text-[#4f5053] transition hover:bg-[#e8e2d6] hover:text-[#14161a] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] dark:border-[#2b2f36] dark:text-[#c8c4bc] dark:hover:bg-[#1c1f25] dark:hover:text-[#f2eee6]"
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
                  <div className="divide-y divide-[#e4ded2] border-t border-[#e4ded2] dark:divide-[#2b2f36] dark:border-[#2b2f36]">
                    {replyAnalysis.conflicts.map((conflict) => (
                      <div key={conflict.id} className="space-y-3 py-4">
                        <span className="font-mono-label text-xs font-semibold uppercase text-[#14161a] dark:text-[#f2eee6]">
                          {conflict.category}
                        </span>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div className="border-l-2 border-[#e4ded2] pl-3 dark:border-[#2b2f36]">
                            <div className="font-mono-label text-[10px] uppercase tracking-wider text-[#727376] dark:text-[#8f9094]">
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
                          <div className="border-l-2 border-[#ff5a36] pl-3">
                            <div className="font-mono-label text-[10px] uppercase tracking-wider text-[#ff5a36]">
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
                            onClick={() => onResolveConflict(conflict, 'original')}
                            className="rounded-sm border border-[#e4ded2] px-3 py-1 text-xs font-semibold text-[#14161a] transition hover:bg-[#e8e2d6] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] dark:border-[#2b2f36] dark:text-[#f2eee6] dark:hover:bg-[#1c1f25]"
                          >
                            Keep Original
                          </button>
                          <button
                            type="button"
                            onClick={() => onResolveConflict(conflict, 'reply')}
                            className="rounded-sm bg-[#ff5a36] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#e84b29] focus:outline-none focus:ring-2 focus:ring-[#ff5a36]"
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
                  <h3 className="font-mono-label text-[11px] font-semibold uppercase tracking-wider text-[#ff5a36]">
                    New Points in Reply ({replyAnalysis.newPoints.length})
                  </h3>
                  <div className="divide-y divide-[#e4ded2] border-t border-[#e4ded2] dark:divide-[#2b2f36] dark:border-[#2b2f36]">
                    {replyAnalysis.newPoints.map((item) => (
                      <div key={item.id} className="space-y-2 py-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono-label text-xs font-semibold uppercase text-[#14161a] dark:text-[#f2eee6]">
                            {item.category}
                          </span>
                          {item.quoteUnverified && (
                            <StatusBadge label={STATUS.UNCLEAR}>Unverified quote</StatusBadge>
                          )}
                        </div>
                        <p className="text-sm text-[#14161a] dark:text-[#f2eee6]">{item.text}</p>
                        {item.quote && (
                          <blockquote className="border-l-2 border-[#ff5a36] pl-3 text-xs italic text-[#4f5053] dark:text-[#c8c4bc]">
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
                            onClick={() => onAddNewPoint(item, STATUS.CONFIRMED)}
                            className="rounded-sm bg-emerald-700 px-3 py-1 text-xs font-semibold text-white transition hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-[#ff5a36]"
                          >
                            Add as Confirmed
                          </button>
                          <button
                            type="button"
                            onClick={() => onAddNewPoint(item, STATUS.UNCLEAR)}
                            className="rounded-sm border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-[#ff5a36] dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-900/60"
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
                  <p className="text-xs italic text-[#727376] dark:text-[#8f9094]">
                    No pending reply updates left to review.
                  </p>
                )}
            </div>
          )}

          {replyHistory.length > 0 && (
            <div className="space-y-1 border-t border-[#e4ded2] pt-3 dark:border-[#2b2f36]">
              <div className="font-mono-label text-[10px] font-semibold uppercase tracking-wider text-[#727376] dark:text-[#8f9094]">
                Reply Update History
              </div>
              <ul className="space-y-1 text-xs text-[#4f5053] dark:text-[#c8c4bc]">
                {replyHistory.slice(0, 5).map((entry, idx) => (
                  <li key={`${entry.at}-${idx}`}>
                    <span className="font-medium text-[#14161a] dark:text-[#f2eee6]">
                      {entry.action}
                    </span>{' '}
                    <span className="font-mono-label text-[11px] text-[#727376] dark:text-[#8f9094]">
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
