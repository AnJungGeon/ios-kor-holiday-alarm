import { DAY } from './date.ts';
import { stableId } from './id.ts';
import { occurrences, toReservations } from './schedule.ts';
import type { Alarm, DayOff, Reservation } from './types.ts';

export const justRang = (alarms: Alarm[], holidays: DayOff[], personal: DayOff[], snoozes: Reservation[], now: number) =>
  [...toReservations(occurrences(alarms, holidays, personal, now - DAY, 2)), ...snoozes]
    .filter((r) => r.at <= now && r.at > now - DAY)
    .sort((a, b) => b.at - a.at);

export function snoozeNext(r: Reservation, now: number): Reservation {
  const at = now + r.snoozeMinutes * 60_000;
  return { ...r, id: stableId(`${r.id}|${at}`), at, snoozeLeft: r.snoozeLeft < 0 ? r.snoozeLeft : r.snoozeLeft - 1 };
}

export const keepSnoozes = (snoozes: Reservation[], before: Alarm[], after: Alarm[]) => {
  const text = (list: Alarm[], id: string) => JSON.stringify(list.find((a) => a.id === id));
  return snoozes.filter((s) => text(after, s.alarmId) !== undefined && text(before, s.alarmId) === text(after, s.alarmId));
};
