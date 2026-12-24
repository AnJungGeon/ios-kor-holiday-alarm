import { dateRange } from '../core/date.ts';
import { mergeDays } from '../core/daysOff.ts';
import type { Alarm } from '../core/types.ts';
import { getState, setState } from './store';
import { update } from './sync';

export function saveAlarm(alarm: Alarm) {
  const { alarms } = getState();
  const exists = alarms.some((a) => a.id === alarm.id);
  return update({ alarms: exists ? alarms.map((a) => (a.id === alarm.id ? alarm : a)) : [...alarms, alarm] });
}

export const removeAlarm = (id: string) => update({ alarms: getState().alarms.filter((a) => a.id !== id) });

export const addDaysOff = (start: string, end: string, name: string) =>
  update({ personal: mergeDays(getState().personal, dateRange(start, end).map((date) => ({ date, name: name.trim() || '휴가' }))) });

export const removeDaysOff = (start: string, end: string) =>
  update({ personal: getState().personal.filter((d) => d.date < start || d.date > end) });

export const dismissSnooze = () => setState({ seenAt: Date.now() });
