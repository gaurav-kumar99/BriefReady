export default function Header({ theme, onToggleTheme, hasWork, onClear }) {
  return (
    <header className="border-b border-[#e4ded2] bg-[#f2eee6] dark:border-[#2b2f36] dark:bg-[#14161a]">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#ff5a36]" aria-hidden="true" />
            <h1 className="font-serif-display text-2xl font-normal tracking-tight text-[#14161a] dark:text-[#f2eee6] sm:text-3xl">
              BriefReady
            </h1>
          </div>
          <p className="text-xs text-[#4f5053] dark:text-[#c8c4bc] sm:text-sm">
            Turn vague client requests into verified briefs
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-3">
          <span className="text-xs text-[#727376] dark:text-[#8f9094]">
            No names, phones, or passwords — sent to Gemini
          </span>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="font-mono-label inline-flex items-center gap-1.5 rounded-sm border border-[#e4ded2] px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-[#14161a] transition hover:bg-[#e8e2d6] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] dark:border-[#2b2f36] dark:text-[#f2eee6] dark:hover:bg-[#1c1f25]"
          >
            <span aria-hidden="true">{theme === 'dark' ? '☀️' : '🌙'}</span>
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>

          {hasWork && (
            <button
              type="button"
              onClick={onClear}
              className="font-mono-label rounded-sm px-2 py-1 text-[11px] font-medium uppercase tracking-wider text-[#4f5053] transition hover:bg-[#e8e2d6] hover:text-[#14161a] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] dark:text-[#c8c4bc] dark:hover:bg-[#1c1f25] dark:hover:text-[#f2eee6]"
            >
              Clear
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
