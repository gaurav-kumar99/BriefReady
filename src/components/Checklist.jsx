export default function Checklist({
  confirmedDeliverables,
  checkedDeliverables,
  doneCount,
  onToggleDeliverable,
}) {
  return (
    <section className="print-section space-y-4 border-b border-[#38240D]/15 pb-8 dark:border-[#FDFBD4]/15">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-mono-label text-[11px] font-medium uppercase tracking-widest text-[#713600]/75 dark:text-[#FDFBD4]/60">
          03 · Checklist
        </h2>
        {confirmedDeliverables.length > 0 && (
          <span className="font-mono-label text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
            {doneCount} / {confirmedDeliverables.length} DONE
          </span>
        )}
      </div>

      {confirmedDeliverables.length > 0 ? (
        <ul className="divide-y divide-[#38240D]/15 border-t border-[#38240D]/15 dark:divide-[#FDFBD4]/15 dark:border-[#FDFBD4]/15">
          {confirmedDeliverables.map((item) => {
            const key = `deliv-${item.originalIndex}`;
            const checked = Boolean(checkedDeliverables[key]);
            return (
              <li
                key={key}
                className="flex items-start gap-3 py-3 transition hover:bg-[#F5F1C1] dark:hover:bg-[#472E12]"
              >
                <input
                  id={key}
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleDeliverable(key)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded-none border-[#38240D]/15 accent-[#C05800] focus:ring-2 focus:ring-[#C05800] dark:border-[#FDFBD4]/15"
                />
                <label htmlFor={key} className="flex-1 cursor-pointer text-sm text-[#713600] dark:text-[#FDFBD4]/85">
                  <span className="font-semibold text-[#38240D] dark:text-[#FDFBD4]">
                    {item.category}:
                  </span>{' '}
                  <span className={checked ? 'line-through text-[#713600]/75 dark:text-[#FDFBD4]/60' : ''}>
                    {item.text}
                  </span>
                  {checked && (
                    <span className="font-mono-label ml-2 text-[11px] font-medium uppercase text-emerald-700 dark:text-emerald-400">
                      [Done]
                    </span>
                  )}
                </label>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm italic text-[#713600]/75 dark:text-[#FDFBD4]/60">
          No confirmed deliverables yet.
        </p>
      )}
    </section>
  );
}
