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
    <section className="print-section space-y-4 border-b border-[#e4ded2] pb-8 dark:border-[#2b2f36]">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 className="font-mono-label text-[11px] font-medium uppercase tracking-widest text-[#727376] dark:text-[#8f9094]">
            04 · Brief
          </h2>
          <p className="mt-1 text-xs text-[#4f5053] dark:text-[#c8c4bc]">
            Confirmed points only; unconfirmed fields remain &ldquo;To be confirmed&rdquo;.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCopyBrief}
            className="rounded-sm border border-[#e4ded2] px-2.5 py-1 text-xs font-medium text-[#14161a] transition hover:bg-[#e8e2d6] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] dark:border-[#2b2f36] dark:text-[#f2eee6] dark:hover:bg-[#1c1f25]"
          >
            {copiedTarget === 'brief' ? 'Copied!' : 'Copy brief'}
          </button>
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
          <button
            type="button"
            onClick={onAddLine}
            className="rounded-sm border border-[#ff5a36]/40 px-2.5 py-1 text-xs font-semibold text-[#ff5a36] transition hover:bg-[#ff5a36]/10 focus:outline-none focus:ring-2 focus:ring-[#ff5a36]"
          >
            + Add line
          </button>
        </div>
      </div>

      <div className="divide-y divide-[#e4ded2] border-t border-[#e4ded2] dark:divide-[#2b2f36] dark:border-[#2b2f36]">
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
              className="font-mono-label w-full border-0 border-b border-transparent bg-transparent py-1 text-xs font-medium uppercase tracking-wider text-[#4f5053] transition focus:border-[#ff5a36] focus:outline-none sm:w-44 dark:text-[#c8c4bc]"
            />
            <input
              type="text"
              value={line.text}
              onChange={(e) => onChangeLine(line.id, 'text', e.target.value)}
              placeholder="Enter requirement..."
              aria-label="Brief field value"
              className={`min-w-0 flex-1 border-0 border-b border-transparent bg-transparent py-1 text-sm transition focus:border-[#ff5a36] focus:outline-none ${
                line.text === 'To be confirmed'
                  ? 'italic text-[#727376] dark:text-[#8f9094]'
                  : 'text-[#14161a] dark:text-[#f2eee6]'
              }`}
            />
            <div className="flex items-center justify-end gap-3">
              {line.edited && (
                <span className="font-mono-label text-[10px] font-semibold uppercase tracking-widest text-[#ff5a36]">
                  EDITED
                </span>
              )}
              <button
                type="button"
                onClick={() => onDeleteLine(line.id)}
                className="font-mono-label rounded-sm px-2 py-0.5 text-[11px] text-rose-700 transition hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-[#ff5a36] dark:text-rose-400 dark:hover:bg-rose-950/50"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
        {briefLines.length === 0 && (
          <p className="py-3 text-xs italic text-[#727376] dark:text-[#8f9094]">
            No lines in the brief. Click &ldquo;+ Add line&rdquo; to add one.
          </p>
        )}
      </div>
    </section>
  );
}
