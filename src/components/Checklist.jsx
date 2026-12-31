export default function Checklist({
  confirmedDeliverables,
  checkedDeliverables,
  doneCount,
  onToggleDeliverable,
}) {
  return (
    <section className="print-section space-y-4 border-b border-[#e4ded2] pb-8 dark:border-[#2b2f36]">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-mono-label text-[11px] font-medium uppercase tracking-widest text-[#727376] dark:text-[#8f9094]">
          03 · Checklist
        </h2>
        {confirmedDeliverables.length > 0 && (
          <span className="font-mono-label text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
            {doneCount} / {confirmedDeliverables.length} DONE
          </span>
        )}
      </div>

      {confirmedDeliverables.length > 0 ? (
        <ul className="divide-y divide-[#e4ded2] border-t border-[#e4ded2] dark:divide-[#2b2f36] dark:border-[#2b2f36]">
          {confirmedDeliverables.map((item) => {
            const key = `deliv-${item.originalIndex}`;
            const checked = Boolean(checkedDeliverables[key]);
            return (
              <li
                key={key}
                className="flex items-start gap-3 py-3 transition hover:bg-[#e8e2d6]/60 dark:hover:bg-[#1c1f25]"
              >
                <input
                  id={key}
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleDeliverable(key)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded-none border-[#e4ded2] accent-[#ff5a36] focus:ring-2 focus:ring-[#ff5a36] dark:border-[#2b2f36]"
                />
                <label htmlFor={key} className="flex-1 cursor-pointer text-sm text-[#4f5053] dark:text-[#c8c4bc]">
                  <span className="font-semibold text-[#14161a] dark:text-[#f2eee6]">
                    {item.category}:
                  </span>{' '}
                  <span className={checked ? 'line-through text-[#727376] dark:text-[#8f9094]' : ''}>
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
        <p className="text-sm italic text-[#727376] dark:text-[#8f9094]">
          No confirmed deliverables yet.
        </p>
      )}
    </section>
  );
}
