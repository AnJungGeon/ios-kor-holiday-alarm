import { stableId } from './id.ts';
import type { Alarm } from './types.ts';

export const SNOOZE_CHOICES = [5, 10, 15, 30];
export const SNOOZE_DEFAULT = SNOOZE_CHOICES[0];

export const newAlarm = (): Alarm => ({
  id: stableId(`${Date.now()}${Math.random()}`),
  label: '',
  hour: 7,
  minute: 0,
  weekdays: [1, 2, 3, 4, 5],
  enabled: true,
  skipHolidays: true,
  snoozeMinutes: SNOOZE_DEFAULT,
  snoozeLimit: 3,
  sound: 'default',
});
