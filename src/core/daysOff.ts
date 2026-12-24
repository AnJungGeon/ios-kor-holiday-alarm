import { addDays } from './date.ts';
import type { DayOff } from './types.ts';

export function groupDays(days: DayOff[]) {
  const out: { start: string; end: string; name: string }[] = [];
  for (const d of days) {
    const last = out[out.length - 1];
    if (last && last.name === d.name && addDays(last.end, 1) === d.date) last.end = d.date;
    else out.push({ start: d.date, end: d.date, name: d.name });
  }
  return out;
}

export function mergeDays(old: DayOff[], added: DayOff[]) {
  const dates = new Set(added.map((d) => d.date));
  return [...old.filter((d) => !dates.has(d.date)), ...added].sort((a, b) => a.date.localeCompare(b.date));
}
