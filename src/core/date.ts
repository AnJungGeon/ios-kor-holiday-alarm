export const DAY = 86_400_000;
const KST = 9 * 3_600_000;

export const kstDate = (ms: number) => new Date(ms + KST).toISOString().slice(0, 10);
export const kstTime = (date: string, hour: number, minute: number) =>
  Date.parse(`${date}T00:00:00Z`) - KST + (hour * 60 + minute) * 60_000;
export const addDays = (date: string, n: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
export const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

export function dateRange(start: string, end: string) {
  const out: string[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d);
  return out;
}

export function monthCells(month: string): (string | null)[] {
  const first = `${month}-01`;
  const cells: (string | null)[] = Array(weekday(first)).fill(null);
  for (let d = first; d.startsWith(month); d = addDays(d, 1)) cells.push(d);
  while (cells.length % 7) cells.push(null);
  return cells;
}

export function isDate(s: string) {
  const ms = Date.parse(`${s}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === s;
}
