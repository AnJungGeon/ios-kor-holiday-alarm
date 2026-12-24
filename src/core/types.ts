export type Alarm = {
  id: string;
  label: string;
  hour: number;
  minute: number;
  weekdays: number[];
  enabled: boolean;
  skipHolidays: boolean;
  snoozeMinutes: number;
  snoozeLimit?: number;
  sound: string;
};

export type DayOff = { date: string; name: string };

export type Occurrence = { alarm: Alarm; date: string; at: number; skip?: string };

export type Reservation = {
  id: string;
  at: number;
  alarmId: string;
  title: string;
  snoozeMinutes: number;
  snoozeLeft: number;
  sound: string;
};

export type Existing = { id: string; state: string; at?: number };

export type DayMark = { state: 'ring' | 'later' | 'pending' | 'off'; partial: boolean };
