import { RIGHT_TABS, STATUS } from '../constants/briefConstants.js';
import StatusBadge from './StatusBadge.jsx';

export default function ReadinessCard({
  readinessScore,
  counts,
  activeTab,
  onChangeTab,
  onExportMarkdown,
  onPrintPdf,
}) {
  return (
    <section className="print-section space-y-5 border-b border-[#38240D]/15 pb-8 dark:border-[#FDFBD4]/15">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div className="space-y-1">
          <div className="font-mono-label text-[11px] font-medium uppercase tracking-widest text-[#713600]/75 dark:text-[#FDFBD4]/60">
            01 · Readiness
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span
              className={`font-mono-label text-4xl font-semibold tracking-tight tabular-nums ${
                readinessScore >= 75
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-[#38240D] dark:text-[#FDFBD4]'
              }`}
            >
              {readinessScore}%
            </span>
            <span className="text-xs text-[#713600] dark:text-[#FDFBD4]/85">
              {counts[STATUS.CONFIRMED]} Confirmed · {counts[STATUS.UNCLEAR]} Unclear · {counts[STATUS.MISSING]} Missing
            </span>
          </div>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportMarkdown}
            className="rounded-sm border border-[#38240D]/15 px-2.5 py-1 text-xs font-medium text-[#38240D] transition hover:bg-[#F5F1C1] focus:outline-none focus:ring-2 focus:ring-[#C05800] dark:border-[#FDFBD4]/15 dark:text-[#FDFBD4] dark:hover:bg-[#472E12]"
          >
            Export .md
          </button>
          <button
            type="button"
            onClick={onPrintPdf}
            className="rounded-sm border border-[#38240D]/15 px-2.5 py-1 text-xs font-medium text-[#38240D] transition hover:bg-[#F5F1C1] focus:outline-none focus:ring-2 focus:ring-[#C05800] dark:border-[#FDFBD4]/15 dark:text-[#FDFBD4] dark:hover:bg-[#472E12]"
          >
            Print / PDF
          </button>
        </div>
      </div>

      {/* Razor-thin 2px progress line */}
      <div
        className="h-[2px] w-full overflow-hidden bg-[#38240D]/15 dark:bg-[#FDFBD4]/15"
        role="progressbar"
        aria-valuenow={readinessScore}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Brief readiness score"
      >
        <div
          className={`h-full transition-all duration-300 ${
            readinessScore >= 75 ? 'bg-emerald-600' : 'bg-[#C05800]'
          }`}
          style={{ width: `${readinessScore}%` }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <StatusBadge label={STATUS.CONFIRMED}>{counts[STATUS.CONFIRMED]} Confirmed</StatusBadge>
          <StatusBadge label={STATUS.UNCLEAR}>{counts[STATUS.UNCLEAR]} Unclear</StatusBadge>
          <StatusBadge label={STATUS.MISSING}>{counts[STATUS.MISSING]} Missing</StatusBadge>
        </div>

        <div className="no-print flex flex-wrap gap-1" role="tablist" aria-label="Workspace sections">
          {RIGHT_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChangeTab(tab.id)}
                className={`font-mono-label rounded-sm px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider transition focus:outline-none focus:ring-2 focus:ring-[#C05800] ${
                  isActive
                    ? 'bg-[#C05800] text-[#FDFBD4]'
                    : 'text-[#713600] hover:bg-[#F5F1C1] hover:text-[#38240D] dark:text-[#FDFBD4]/85 dark:hover:bg-[#472E12] dark:hover:text-[#FDFBD4]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
