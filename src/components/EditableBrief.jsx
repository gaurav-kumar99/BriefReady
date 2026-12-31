export default function EditableBrief({
  briefLines,
  copiedTarget,
  onCopyBrief,
  onExportMarkdown,
  onPrintPdf,
  onAddLine,
  onChangeLine,
  onDeleteLine,
}) {
  return (
    <section className="print-section space-y-4 border-b border-[#38240D]/15 pb-8 dark:border-[#FDFBD4]/15">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 className="font-mono-label text-[11px] font-medium uppercase tracking-widest text-[#713600]/75 dark:text-[#FDFBD4]/60">
            04 · Brief
          </h2>
          <p className="mt-1 text-xs text-[#713600] dark:text-[#FDFBD4]/85">
            Confirmed points only; unconfirmed fields remain &ldquo;To be confirmed&rdquo;.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCopyBrief}
            className="rounded-sm border border-[#38240D]/15 px-2.5 py-1 text-xs font-medium text-[#38240D] transition hover:bg-[#F5F1C1] focus:outline-none focus:ring-2 focus:ring-[#C05800] dark:border-[#FDFBD4]/15 dark:text-[#FDFBD4] dark:hover:bg-[#472E12]"
          >
            {copiedTarget === 'brief' ? 'Copied!' : 'Copy brief'}
          </button>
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
          <button
            type="button"
            onClick={onAddLine}
            className="rounded-sm border border-[#C05800]/50 px-2.5 py-1 text-xs font-semibold text-[#C05800] transition hover:bg-[#C05800]/10 focus:outline-none focus:ring-2 focus:ring-[#C05800]"
          >
            + Add line
          </button>
        </div>
      </div>

      <div className="divide-y divide-[#38240D]/15 border-t border-[#38240D]/15 dark:divide-[#FDFBD4]/15 dark:border-[#FDFBD4]/15">
        {briefLines.map((line) => (
          <div
            key={line.id}
            className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center"
          >
            <input
              type="text"
              value={line.category}
              onChange={(e) => onChangeLine(line.id, 'category', e.target.value)}
              aria-label="Brief field category"
              className="font-mono-label w-full border-0 border-b border-transparent bg-transparent py-1 text-xs font-medium uppercase tracking-wider text-[#713600] transition focus:border-[#C05800] focus:outline-none sm:w-44 dark:text-[#FDFBD4]/85"
            />
            <input
              type="text"
              value={line.text}
              onChange={(e) => onChangeLine(line.id, 'text', e.target.value)}
              placeholder="Enter requirement..."
              aria-label="Brief field value"
              className={`min-w-0 flex-1 border-0 border-b border-transparent bg-transparent py-1 text-sm transition placeholder:text-[#713600]/65 focus:border-[#C05800] focus:outline-none dark:placeholder:text-[#FDFBD4]/50 ${
                line.text === 'To be confirmed'
                  ? 'italic text-[#713600]/75 dark:text-[#FDFBD4]/60'
                  : 'text-[#38240D] dark:text-[#FDFBD4]'
              }`}
            />
            <div className="no-print flex items-center justify-end gap-3">
              {line.edited && (
                <span className="font-mono-label text-[10px] font-semibold uppercase tracking-widest text-[#C05800]">
                  EDITED
                </span>
              )}
              <button
                type="button"
                onClick={() => onDeleteLine(line.id)}
                className="font-mono-label rounded-sm px-2 py-0.5 text-[11px] text-rose-700 transition hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-[#C05800] dark:text-rose-400 dark:hover:bg-rose-950/50"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
        {briefLines.length === 0 && (
          <p className="py-3 text-xs italic text-[#713600]/75 dark:text-[#FDFBD4]/60">
            No lines in the brief. Click &ldquo;+ Add line&rdquo; to add one.
          </p>
        )}
      </div>
    </section>
  );
}
