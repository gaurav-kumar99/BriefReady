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
    <section className="print-section space-y-5 border-b border-[#e4ded2] pb-8 dark:border-[#2b2f36]">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div className="space-y-1">
          <div className="font-mono-label text-[11px] font-medium uppercase tracking-widest text-[#727376] dark:text-[#8f9094]">
            01 · Readiness
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span
              className={`font-mono-label text-4xl font-semibold tracking-tight tabular-nums ${
                readinessScore >= 75
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-[#14161a] dark:text-[#f2eee6]'
              }`}
            >
              {readinessScore}%
            </span>
            <span className="text-xs text-[#4f5053] dark:text-[#c8c4bc]">
              {counts[STATUS.CONFIRMED]} Confirmed · {counts[STATUS.UNCLEAR]} Unclear · {counts[STATUS.MISSING]} Missing
            </span>
          </div>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportMarkdown}
            className="rounded-sm border border-[#e4ded2] px-2.5 py-1 text-xs font-medium text-[#14161a] transition hover:bg-[#e8e2d6] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] dark:border-[#2b2f36] dark:text-[#f2eee6] dark:hover:bg-[#1c1f25]"
          >
            Export .md
          </button>
          <button
            type="button"
            onClick={onPrintPdf}
            className="rounded-sm border border-[#e4ded2] px-2.5 py-1 text-xs font-medium text-[#14161a] transition hover:bg-[#e8e2d6] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] dark:border-[#2b2f36] dark:text-[#f2eee6] dark:hover:bg-[#1c1f25]"
          >
            Print / PDF
          </button>
        </div>
      </div>

      {/* Razor-thin 2px progress line */}
      <div
        className="h-[2px] w-full overflow-hidden bg-[#e4ded2] dark:bg-[#2b2f36]"
        role="progressbar"
        aria-valuenow={readinessScore}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Brief readiness score"
      >
        <div
          className={`h-full transition-all duration-300 ${
            readinessScore >= 75 ? 'bg-emerald-600' : 'bg-[#ff5a36]'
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
                className={`font-mono-label rounded-sm px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider transition focus:outline-none focus:ring-2 focus:ring-[#ff5a36] ${
                  isActive
                    ? 'bg-[#ff5a36] text-white'
                    : 'text-[#4f5053] hover:bg-[#e8e2d6] hover:text-[#14161a] dark:text-[#c8c4bc] dark:hover:bg-[#1c1f25] dark:hover:text-[#f2eee6]'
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
