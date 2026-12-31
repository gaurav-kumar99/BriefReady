import { STATUS } from '../constants/briefConstants.js';

const EDITORIAL_STATUS_STYLES = {
  [STATUS.CONFIRMED]: 'text-emerald-800 dark:text-emerald-300',
  [STATUS.UNCLEAR]: 'text-amber-800 dark:text-amber-300',
  [STATUS.MISSING]: 'text-rose-800 dark:text-rose-300',
};

const EDITORIAL_DOT_STYLES = {
  [STATUS.CONFIRMED]: 'bg-emerald-700 dark:bg-emerald-400',
  [STATUS.UNCLEAR]: 'bg-amber-600 dark:bg-amber-400',
  [STATUS.MISSING]: 'bg-rose-700 dark:bg-rose-400',
};

export default function StatusBadge({ label, children, className = '' }) {
  const textStyle = EDITORIAL_STATUS_STYLES[label] || EDITORIAL_STATUS_STYLES[STATUS.UNCLEAR];
  const dotStyle = EDITORIAL_DOT_STYLES[label] || EDITORIAL_DOT_STYLES[STATUS.UNCLEAR];
  return (
    <span
      className={`font-mono-label inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider ${textStyle} ${className}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotStyle}`} aria-hidden="true" />
      {children || label}
    </span>
  );
}
