export const num = (n: number) => n.toLocaleString("en-US");
export const kg = (n: number | null | undefined) => (n == null ? "—" : Number.isInteger(n) ? String(n) : n.toFixed(1));
export function clock(sec: number) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
export function timeAgo(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}
export function repsLabel(reps: number, timed: boolean) {
  if (!timed) return `${reps}`;
  return reps >= 120 ? `${Math.round(reps / 60)} min` : `${reps} s`;
}
