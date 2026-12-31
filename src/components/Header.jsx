export default function Header({ theme, onToggleTheme, hasWork, onClear }) {
  return (
    <header className="border-b border-[#38240D]/15 bg-[#FDFBD4] dark:border-[#FDFBD4]/15 dark:bg-[#38240D]">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#C05800]" aria-hidden="true" />
            <h1 className="font-serif-display text-2xl font-normal tracking-tight text-[#38240D] dark:text-[#FDFBD4] sm:text-3xl">
              BriefReady
            </h1>
          </div>
          <p className="text-xs text-[#713600] dark:text-[#FDFBD4]/85 sm:text-sm">
            Turn vague client requests into verified briefs
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-3">
          <span className="text-xs text-[#713600]/75 dark:text-[#FDFBD4]/60">
            No names, phones, or passwords — sent to Gemini
          </span>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="font-mono-label inline-flex items-center gap-1.5 rounded-sm border border-[#38240D]/15 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-[#38240D] transition hover:bg-[#F5F1C1] focus:outline-none focus:ring-2 focus:ring-[#C05800] dark:border-[#FDFBD4]/15 dark:text-[#FDFBD4] dark:hover:bg-[#472E12]"
          >
            <span aria-hidden="true">{theme === 'dark' ? '☀️' : '🌙'}</span>
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>

          {hasWork && (
            <button
              type="button"
              onClick={onClear}
              className="font-mono-label rounded-sm px-2 py-1 text-[11px] font-medium uppercase tracking-wider text-[#713600] transition hover:bg-[#F5F1C1] hover:text-[#38240D] focus:outline-none focus:ring-2 focus:ring-[#C05800] dark:text-[#FDFBD4]/85 dark:hover:bg-[#472E12] dark:hover:text-[#FDFBD4]"
            >
              Clear
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
