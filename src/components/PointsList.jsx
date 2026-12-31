import { PRIORITY_LABELS, STATUS } from '../constants/briefConstants.js';
import StatusBadge from './StatusBadge.jsx';

const LEFT_BAR_STYLES = {
  [STATUS.CONFIRMED]: 'border-l-emerald-600 dark:border-l-emerald-400',
  [STATUS.UNCLEAR]: 'border-l-amber-500 dark:border-l-amber-400',
  [STATUS.MISSING]: 'border-l-rose-600 dark:border-l-rose-400',
};

export default function PointsList({ points, selectedPointIndex, onSelectPoint }) {
  return (
    <section className="print-section space-y-4 border-b border-[#38240D]/15 pb-8 dark:border-[#FDFBD4]/15">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-mono-label text-[11px] font-medium uppercase tracking-widest text-[#713600]/75 dark:text-[#FDFBD4]/60">
          02 · Points
        </h2>
        <span className="no-print text-xs text-[#713600]/75 dark:text-[#FDFBD4]/60">
          Click a row to highlight its quote
        </span>
      </div>

      <div className="divide-y divide-[#38240D]/15 border-t border-[#38240D]/15 dark:divide-[#FDFBD4]/15 dark:border-[#FDFBD4]/15">
        {points.map((point, index) => {
          const isSelected = selectedPointIndex === index;
          const barStyle = LEFT_BAR_STYLES[point.label] || LEFT_BAR_STYLES[STATUS.UNCLEAR];

          return (
            <button
              key={`${point.category}-${index}`}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectPoint(index)}
              className={`w-full border-l-2 py-4 pl-4 pr-3 text-left transition focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#C05800] ${barStyle} ${
                isSelected
                  ? 'bg-[#F5F1C1] dark:bg-[#472E12]'
                  : 'bg-transparent hover:bg-[#F5F1C1] dark:hover:bg-[#472E12]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <StatusBadge label={point.label} />
                  <span className="font-mono-label text-[11px] font-medium uppercase tracking-wider text-[#713600] dark:text-[#FDFBD4]/85">
                    {point.category}
                  </span>
                  {point.quoteUnverified && (
                    <span className="font-mono-label text-[11px] font-medium text-amber-800 dark:text-amber-300">
                      · UNVERIFIED QUOTE
                    </span>
                  )}
                </div>
                <span className="font-mono-label text-[11px] text-[#713600]/75 dark:text-[#FDFBD4]/60">
                  {PRIORITY_LABELS[point.priority] || PRIORITY_LABELS[2]}
                </span>
              </div>

              <p className="mt-2 text-sm font-medium leading-relaxed text-[#38240D] dark:text-[#FDFBD4]">
                {point.text}
              </p>

              {point.quote && (
                <blockquote className="mt-2 border-l-2 border-[#C05800] pl-3 text-xs italic leading-relaxed text-[#713600] dark:text-[#FDFBD4]/85">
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
