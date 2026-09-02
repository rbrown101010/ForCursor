const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const currencyCompact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});
const integer = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const relative = new Intl.RelativeTimeFormat("en-US", { numeric: "auto" });
const dayFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const timeFormat = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
const dateTimeFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export type MetricFormat = "currency" | "months" | "count" | "percent";

export function formatCurrency(value: number, style: "full" | "compact" = "full"): string {
  return style === "compact" ? currencyCompact.format(value) : currency.format(value);
}

export function formatNumber(value: number, style: "full" | "compact" = "full"): string {
  return style === "compact" ? compact.format(value) : integer.format(value);
}

export function formatMetric(value: number, format: MetricFormat, style: "full" | "compact" = "full"): string {
  switch (format) {
    case "currency":
      return formatCurrency(value, style);
    case "months":
      return `${integer.format(value)} mo`;
    case "percent":
      return `${integer.format(value)}%`;
    default:
      return formatNumber(value, style);
  }
}

export function formatDelta(value: number, format: MetricFormat): string {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${formatMetric(Math.abs(value), format, "compact")}`;
}

export function formatPercentChange(current: number, previous: number): string | null {
  if (previous <= 0) return null;
  const pct = ((current - previous) / previous) * 100;
  const sign = pct > 0 ? "+" : pct < 0 ? "−" : "";
  return `${sign}${Math.abs(pct).toFixed(0)}%`;
}

export function relativeTime(timestamp: number, now = Date.now()): string {
  const diff = timestamp - now;
  const abs = Math.abs(diff);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (abs < minute) return "just now";
  if (abs < hour) return relative.format(Math.round(diff / minute), "minute");
  if (abs < day) return relative.format(Math.round(diff / hour), "hour");
  if (abs < 7 * day) return relative.format(Math.round(diff / day), "day");
  return dayFormat.format(new Date(timestamp));
}

export function formatDay(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return dayFormat.format(new Date(y, m - 1, d));
}

export function formatTime(timestamp: number): string {
  return timeFormat.format(new Date(timestamp));
}

export function formatDateTime(timestamp: number): string {
  return dateTimeFormat.format(new Date(timestamp));
}

export function todayString(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Due-date status relative to today (YYYY-MM-DD strings compare lexically). */
export function dueState(dueDate: string | undefined): "overdue" | "today" | "soon" | "later" | null {
  if (!dueDate) return null;
  const today = todayString();
  if (dueDate < today) return "overdue";
  if (dueDate === today) return "today";
  const inThree = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
  return dueDate <= inThree ? "soon" : "later";
}

export function titleCase(s: string): string {
  return s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
