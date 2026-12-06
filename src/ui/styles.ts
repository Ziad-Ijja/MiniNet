// Shared presentation classes (WebClient only; no behavior).
const base =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50";

export const ui = {
  primary: `${base} bg-accent text-on-accent shadow-sm hover:bg-accent-strong`,
  secondary: `${base} border border-line bg-surface text-ink hover:border-accent/40 hover:bg-accent-soft`,
  ghost: `${base} text-muted hover:bg-accent-soft hover:text-accent`,
  danger: `${base} border border-danger/30 bg-surface text-danger hover:bg-danger-soft`,
  field:
    "block min-h-11 w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-base text-ink placeholder:text-subtle transition-colors duration-200 focus:border-accent focus:ring-4 focus:ring-accent/15 focus:outline-none disabled:opacity-60",
  card: "rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)]",
  label: "block text-sm font-semibold text-ink",
  help: "mt-1.5 block text-xs font-normal text-muted",
  alert:
    "flex items-start gap-3 rounded-xl border border-danger/25 bg-danger-soft p-4 text-sm font-medium text-danger",
  status: "min-h-5 text-sm text-muted [overflow-wrap:anywhere]",
  skeleton: "rounded bg-line/70 motion-safe:animate-pulse",
} as const;

/** Compact relative time ("now", "5m", "3h", "2d") with a date fallback. */
export function relativeTime(value: string) {
  const date = new Date(value);
  const seconds = Math.round((Date.now() - date.getTime()) / 1000);
  if (seconds < 45) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d`;
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export function fullDate(value: string) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
