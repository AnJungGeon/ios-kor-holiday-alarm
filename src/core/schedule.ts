import { addDays, kstDate, kstTime, weekday } from './date.ts';
import { stableId } from './id.ts';
import type { Alarm, DayMark, DayOff, Occurrence, Reservation } from './types.ts';

export const HORIZON_DAYS = 60;

export function occurrences(
  alarms: Alarm[],
  holidays: DayOff[],
  personal: DayOff[],
  now: number,
  days = HORIZON_DAYS,
  from = kstDate(now),
): Occurrence[] {
  const names = (list: DayOff[]) => {
    const m = new Map<string, string>();
    for (const d of list) m.set(d.date, m.has(d.date) ? `${m.get(d.date)}, ${d.name}` : d.name);
    return m;
  };
  const holiday = names(holidays);
  const off = names(personal);
  const out: Occurrence[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(from, i);
    for (const alarm of alarms) {
      if (!alarm.enabled || !alarm.weekdays.includes(weekday(date))) continue;
      const at = kstTime(date, alarm.hour, alarm.minute);
      if (at <= now) continue;
      const skip = off.get(date) ?? (alarm.skipHolidays ? holiday.get(date) : undefined);
      out.push(skip === undefined ? { alarm, date, at } : { alarm, date, at, skip });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

const PRIORITY = ['pending', 'ring', 'later', 'off'] as const;

export function dayMarks(list: Occurrence[], bookedUntil: number, last: string) {
  const out = new Map<string, DayMark>();
  for (const o of list) {
    const state = o.skip !== undefined ? 'off' : o.at < bookedUntil ? 'ring' : o.date > last ? 'later' : 'pending';
    const old = out.get(o.date);
    if (!old) out.set(o.date, { state, partial: false });
    else {
      out.set(o.date, {
        state: PRIORITY.find((p) => p === old.state || p === state)!,
        partial: old.partial || (old.state === 'off') !== (state === 'off'),
      });
    }
  }
  return out;
}

export function toReservations(list: Occurrence[]): Reservation[] {
  return list
    .filter((o) => o.skip === undefined)
    .map(({ alarm: a, at }) => {
      const title = a.label.trim() || '알람';
      const snoozeLeft = a.snoozeMinutes ? a.snoozeLimit || -1 : 0;
      return {
        id: stableId([a.id, at, title, a.snoozeMinutes, snoozeLeft, a.sound].join('|')),
        at,
        alarmId: a.id,
        title,
        snoozeMinutes: a.snoozeMinutes,
        snoozeLeft,
        sound: a.sound,
      };
    });
}
