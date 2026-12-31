import { PRIORITY_LABELS } from '../constants/briefConstants.js';
import StatusBadge from './StatusBadge.jsx';

export default function QuestionsList({
  rankedQuestions,
  questionDrafts,
  copiedTarget,
  onCopyQuestions,
  onSelectChoice,
  onCustomChoiceText,
}) {
  return (
    <section className="print-section space-y-4 border-b border-[#38240D]/15 pb-8 dark:border-[#FDFBD4]/15">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 className="font-mono-label text-[11px] font-medium uppercase tracking-widest text-[#713600]/75 dark:text-[#FDFBD4]/60">
            05 · Questions
          </h2>
          <p className="mt-1 text-xs text-[#713600] dark:text-[#FDFBD4]/85">
            Ranked by impact: 1) Changes what will be built, 2) Date &amp; effort, 3) Look &amp; details.
          </p>
        </div>
        <button
          type="button"
          onClick={onCopyQuestions}
          className="no-print rounded-sm border border-[#38240D]/15 px-2.5 py-1 text-xs font-medium text-[#38240D] transition hover:bg-[#F5F1C1] focus:outline-none focus:ring-2 focus:ring-[#C05800] dark:border-[#FDFBD4]/15 dark:text-[#FDFBD4] dark:hover:bg-[#472E12]"
        >
          {copiedTarget === 'questions' ? 'Copied!' : 'Copy questions'}
        </button>
      </div>

      {rankedQuestions.length > 0 ? (
        <ol className="divide-y divide-[#38240D]/15 border-t border-[#38240D]/15 dark:divide-[#FDFBD4]/15 dark:border-[#FDFBD4]/15">
          {rankedQuestions.map((q, rankIdx) => {
            const choices = (q.options || []).slice(0, 3);
            const draft = questionDrafts[q.pointIndex] || { selected: '', custom: '' };
            const num = String(rankIdx + 1).padStart(2, '0');

            return (
              <li key={`q-${q.pointIndex}`} className="py-5">
                <div className="flex items-start gap-4">
                  <span className="font-mono-label pt-0.5 text-sm font-semibold text-[#C05800]">
                    {num}
                  </span>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <StatusBadge label={q.label} />
                      <span className="font-mono-label text-[11px] uppercase tracking-wider text-[#713600] dark:text-[#FDFBD4]/85">
                        {q.category}
                      </span>
                      <span className="font-mono-label text-[11px] text-[#713600]/75 dark:text-[#FDFBD4]/60">
                        {q.tierLabel} · {PRIORITY_LABELS[q.priority] || PRIORITY_LABELS[2]}
                      </span>
                    </div>

                    <p className="text-sm font-semibold leading-relaxed text-[#38240D] dark:text-[#FDFBD4]">
                      {q.question || q.text}
                    </p>

                    <p className="text-xs text-[#713600] dark:text-[#FDFBD4]/85">
                      <span className="font-medium text-[#38240D] dark:text-[#FDFBD4]">Why ask:</span>{' '}
                      {q.reason}
                    </p>

                    <div className="no-print space-y-2 pt-2">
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
                              onClick={() => onSelectChoice(q.pointIndex, opt)}
                              className={`rounded-sm border px-2.5 py-1 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-[#C05800] ${
                                isPicked
                                  ? 'border-[#C05800] bg-[#C05800] text-[#FDFBD4]'
                                  : 'border-[#38240D]/15 text-[#713600] hover:border-[#C05800]/60 hover:bg-[#F5F1C1] hover:text-[#38240D] dark:border-[#FDFBD4]/15 dark:text-[#FDFBD4]/85 dark:hover:border-[#C05800]/60 dark:hover:bg-[#472E12] dark:hover:text-[#FDFBD4]'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          aria-pressed={draft.selected === 'Something else'}
                          onClick={() => onSelectChoice(q.pointIndex, 'Something else')}
                          className={`rounded-sm border px-2.5 py-1 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-[#C05800] ${
                            draft.selected === 'Something else'
                              ? 'border-[#C05800] bg-[#C05800] text-[#FDFBD4]'
                              : 'border-[#38240D]/15 text-[#713600] hover:border-[#C05800]/60 hover:bg-[#F5F1C1] hover:text-[#38240D] dark:border-[#FDFBD4]/15 dark:text-[#FDFBD4]/85 dark:hover:border-[#C05800]/60 dark:hover:bg-[#472E12] dark:hover:text-[#FDFBD4]'
                          }`}
                        >
                          Something else
                        </button>
                      </div>

                      {draft.selected === 'Something else' && (
                        <input
                          type="text"
                          value={draft.custom || ''}
                          onChange={(e) => onCustomChoiceText(q.pointIndex, e.target.value)}
                          placeholder="Type another option or note for the client..."
                          aria-label={`Custom option for ${q.category}`}
                          className="w-full border-0 border-b border-[#38240D]/15 bg-transparent py-1.5 text-xs text-[#38240D] placeholder:text-[#713600]/65 focus:border-[#C05800] focus:outline-none dark:border-[#FDFBD4]/15 dark:text-[#FDFBD4] dark:placeholder:text-[#FDFBD4]/50"
                        />
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-sm italic text-[#713600]/75 dark:text-[#FDFBD4]/60">
          No unclear or missing items to ask about.
        </p>
      )}
    </section>
  );
}
