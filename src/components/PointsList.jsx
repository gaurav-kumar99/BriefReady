import { PRIORITY_LABELS, STATUS } from '../constants/briefConstants.js';
import StatusBadge from './StatusBadge.jsx';

const LEFT_BAR_STYLES = {
  [STATUS.CONFIRMED]: 'border-l-emerald-600 dark:border-l-emerald-400',
  [STATUS.UNCLEAR]: 'border-l-amber-500 dark:border-l-amber-400',
  [STATUS.MISSING]: 'border-l-rose-600 dark:border-l-rose-400',
};

export default function PointsList({ points, selectedPointIndex, onSelectPoint }) {
  return (
    <section className="print-section space-y-4 border-b border-[#e4ded2] pb-8 dark:border-[#2b2f36]">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-mono-label text-[11px] font-medium uppercase tracking-widest text-[#727376] dark:text-[#8f9094]">
          02 · Points
        </h2>
        <span className="no-print text-xs text-[#727376] dark:text-[#8f9094]">
          Click a row to highlight its quote
        </span>
      </div>

      <div className="divide-y divide-[#e4ded2] border-t border-[#e4ded2] dark:divide-[#2b2f36] dark:border-[#2b2f36]">
        {points.map((point, index) => {
          const isSelected = selectedPointIndex === index;
          const barStyle = LEFT_BAR_STYLES[point.label] || LEFT_BAR_STYLES[STATUS.UNCLEAR];

          return (
            <button
              key={`${point.category}-${index}`}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectPoint(index)}
              className={`w-full border-l-2 py-4 pl-4 pr-3 text-left transition focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#ff5a36] ${barStyle} ${
                isSelected
                  ? 'bg-[#e8e2d6] dark:bg-[#1c1f25]'
                  : 'bg-transparent hover:bg-[#e8e2d6] dark:hover:bg-[#1c1f25]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <StatusBadge label={point.label} />
                  <span className="font-mono-label text-[11px] font-medium uppercase tracking-wider text-[#4f5053] dark:text-[#c8c4bc]">
                    {point.category}
                  </span>
                  {point.quoteUnverified && (
                    <span className="font-mono-label text-[11px] font-medium text-amber-800 dark:text-amber-300">
                      · UNVERIFIED QUOTE
                    </span>
                  )}
                </div>
                <span className="font-mono-label text-[11px] text-[#727376] dark:text-[#8f9094]">
                  {PRIORITY_LABELS[point.priority] || PRIORITY_LABELS[2]}
                </span>
              </div>

              <p className="mt-2 text-sm font-medium leading-relaxed text-[#14161a] dark:text-[#f2eee6]">
                {point.text}
              </p>

              {point.quote && (
                <blockquote className="mt-2 border-l-2 border-[#ff5a36] pl-3 text-xs italic leading-relaxed text-[#4f5053] dark:text-[#c8c4bc]">
                  &ldquo;{point.quote}&rdquo;
                </blockquote>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
