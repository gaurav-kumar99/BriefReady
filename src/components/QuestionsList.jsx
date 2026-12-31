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
    <section className="print-section space-y-4 border-b border-[#e4ded2] pb-8 dark:border-[#2b2f36]">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 className="font-mono-label text-[11px] font-medium uppercase tracking-widest text-[#727376] dark:text-[#8f9094]">
            05 · Questions
          </h2>
          <p className="mt-1 text-xs text-[#4f5053] dark:text-[#c8c4bc]">
            Ranked by impact: 1) Changes what will be built, 2) Date &amp; effort, 3) Look &amp; details.
          </p>
        </div>
        <button
          type="button"
          onClick={onCopyQuestions}
          className="no-print rounded-sm border border-[#e4ded2] px-2.5 py-1 text-xs font-medium text-[#14161a] transition hover:bg-[#e8e2d6] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] dark:border-[#2b2f36] dark:text-[#f2eee6] dark:hover:bg-[#1c1f25]"
        >
          {copiedTarget === 'questions' ? 'Copied!' : 'Copy questions'}
        </button>
      </div>

      {rankedQuestions.length > 0 ? (
        <ol className="divide-y divide-[#e4ded2] border-t border-[#e4ded2] dark:divide-[#2b2f36] dark:border-[#2b2f36]">
          {rankedQuestions.map((q, rankIdx) => {
            const choices = (q.options || []).slice(0, 3);
            const draft = questionDrafts[q.pointIndex] || { selected: '', custom: '' };
            const num = String(rankIdx + 1).padStart(2, '0');

            return (
              <li key={`q-${q.pointIndex}`} className="py-5">
                <div className="flex items-start gap-4">
                  <span className="font-mono-label pt-0.5 text-sm font-semibold text-[#ff5a36]">
                    {num}
                  </span>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <StatusBadge label={q.label} />
                      <span className="font-mono-label text-[11px] uppercase tracking-wider text-[#4f5053] dark:text-[#c8c4bc]">
                        {q.category}
                      </span>
                      <span className="font-mono-label text-[11px] text-[#727376] dark:text-[#8f9094]">
                        {q.tierLabel} · {PRIORITY_LABELS[q.priority] || PRIORITY_LABELS[2]}
                      </span>
                    </div>

                    <p className="text-sm font-semibold leading-relaxed text-[#14161a] dark:text-[#f2eee6]">
                      {q.question || q.text}
                    </p>

                    <p className="text-xs text-[#4f5053] dark:text-[#c8c4bc]">
                      <span className="font-medium text-[#14161a] dark:text-[#f2eee6]">Why ask:</span>{' '}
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
                              className={`rounded-sm border px-2.5 py-1 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-[#ff5a36] ${
                                isPicked
                                  ? 'border-[#ff5a36] bg-[#ff5a36] text-white'
                                  : 'border-[#e4ded2] text-[#4f5053] hover:border-[#ff5a36]/60 hover:bg-[#e8e2d6] hover:text-[#14161a] dark:border-[#2b2f36] dark:text-[#c8c4bc] dark:hover:border-[#ff5a36]/60 dark:hover:bg-[#1c1f25] dark:hover:text-[#f2eee6]'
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
                          className={`rounded-sm border px-2.5 py-1 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-[#ff5a36] ${
                            draft.selected === 'Something else'
                              ? 'border-[#ff5a36] bg-[#ff5a36] text-white'
                              : 'border-[#e4ded2] text-[#4f5053] hover:border-[#ff5a36]/60 hover:bg-[#e8e2d6] hover:text-[#14161a] dark:border-[#2b2f36] dark:text-[#c8c4bc] dark:hover:border-[#ff5a36]/60 dark:hover:bg-[#1c1f25] dark:hover:text-[#f2eee6]'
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
                          className="w-full border-0 border-b border-[#e4ded2] bg-transparent py-1.5 text-xs text-[#14161a] placeholder:text-[#727376] focus:border-[#ff5a36] focus:outline-none dark:border-[#2b2f36] dark:text-[#f2eee6] dark:placeholder:text-[#8f9094]"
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
        <p className="text-sm italic text-[#727376] dark:text-[#8f9094]">
          No unclear or missing items to ask about.
        </p>
      )}
    </section>
  );
}
