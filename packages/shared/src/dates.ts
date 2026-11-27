/** Date helpers that work on plain YYYY-MM-DD strings in UTC, so server and app agree. */
export function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
export function parseISODate(s: string): Date {
  return new Date(s + "T00:00:00.000Z");
}
export function addDays(s: string, n: number): string {
  const d = parseISODate(s);
  d.setUTCDate(d.getUTCDate() + n);
  return toISODate(d);
}
/** 0 = Monday ... 6 = Sunday */
export function weekdayIndex(s: string): number {
  return (parseISODate(s).getUTCDay() + 6) % 7;
}
export function startOfWeek(s: string): string {
  return addDays(s, -weekdayIndex(s));
}
export function diffDays(a: string, b: string): number {
  return Math.round((parseISODate(a).getTime() - parseISODate(b).getTime()) / 86400000);
}
export const WEEKDAY_SHORT = ["M", "T", "W", "T", "F", "S", "S"];
export const WEEKDAY_NAME = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function prettyDate(s: string): string {
  const d = parseISODate(s);
  return `${WEEKDAY_NAME[weekdayIndex(s)]} ${d.getUTCDate()} ${MONTH_SHORT[d.getUTCMonth()]}`;
}
