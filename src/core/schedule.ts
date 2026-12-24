// 날짜 계산·예약 비교. 화면·네이티브 코드에 의존하지 않으므로 node 로 바로 테스트한다.

export type Alarm = {
  id: string;
  label: string;
  hour: number;
  minute: number;
  weekdays: number[]; // 0=일 … 6=토
  enabled: boolean;
  skipHolidays: boolean;
  snoozeMinutes: number; // 0 이면 다시 알림 없음
  snoozeLimit?: number; // 다시 알림 횟수. 없거나 0 이면 계속 반복
  sound: string; // 'default' 또는 앱에 넣은 소리 파일 이름
};

export type DayOff = { date: string; name: string }; // date = YYYY-MM-DD (한국 날짜)

export type Occurrence = { alarm: Alarm; date: string; at: number; skip?: string };

export type Reservation = {
  id: string;
  at: number;
  alarmId: string;
  title: string;
  snoozeMinutes: number;
  snoozeLeft: number; // 남은 다시 알림 횟수. 0 이면 버튼 없음, -1 이면 계속
  sound: string;
};

export type Existing = { id: string; state: string; at?: number };

export const HORIZON_DAYS = 60;
export const WARN_BEFORE_DAYS = 7;
export const DAY = 86_400_000;
const KST = 9 * 3_600_000; // 한국은 서머타임이 없어 항상 +9시간이다.

export const kstDate = (ms: number) => new Date(ms + KST).toISOString().slice(0, 10);
export const kstTime = (date: string, hour: number, minute: number) =>
  Date.parse(`${date}T00:00:00Z`) - KST + (hour * 60 + minute) * 60_000;
export const addDays = (date: string, n: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
export const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

/** 시작과 끝을 모두 포함한 날짜 목록 */
export function dateRange(start: string, end: string) {
  const out: string[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d);
  return out;
}

/** 이름이 같고 날짜가 이어지는 휴일을 한 묶음으로 만든다. 날짜순으로 받는다. */
export function groupDays(days: DayOff[]) {
  const out: { start: string; end: string; name: string }[] = [];
  for (const d of days) {
    const last = out[out.length - 1];
    if (last && last.name === d.name && addDays(last.end, 1) === d.date) last.end = d.date;
    else out.push({ start: d.date, end: d.date, name: d.name });
  }
  return out;
}

/** 그 달의 달력 칸. 일요일부터 시작하고 빈칸은 null 이다. */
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

/** 오늘부터 days 일 동안 울릴 날과 제외되는 날(사유 포함)을 시간순으로 돌려준다. */
export function occurrences(
  alarms: Alarm[],
  holidays: DayOff[],
  personal: DayOff[],
  now: number,
  days = HORIZON_DAYS,
): Occurrence[] {
  const names = (list: DayOff[]) => {
    const m = new Map<string, string>();
    for (const d of list) m.set(d.date, m.has(d.date) ? `${m.get(d.date)}, ${d.name}` : d.name);
    return m;
  };
  const holiday = names(holidays);
  const off = names(personal);
  const today = kstDate(now);
  const out: Occurrence[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(today, i);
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

export type DayMark = { state: 'ring' | 'pending' | 'off'; partial: boolean };

/**
 * 날짜별 표시. ring=예약돼 울림, pending=울려야 하지만 아직 예약 안 됨, off=모두 쉼.
 * partial 은 울리는 알람과 쉬는 알람이 같은 날에 섞였다는 뜻이다.
 */
export function dayMarks(list: Occurrence[], bookedUntil: number) {
  const out = new Map<string, DayMark>();
  for (const o of list) {
    const state = o.skip !== undefined ? 'off' : o.at < bookedUntil ? 'ring' : 'pending';
    const old = out.get(o.date);
    if (!old) out.set(o.date, { state, partial: false });
    else {
      out.set(o.date, {
        state: [old.state, state].includes('pending') ? 'pending' : [old.state, state].includes('ring') ? 'ring' : 'off',
        partial: old.partial || (old.state === 'off') !== (state === 'off'),
      });
    }
  }
  return out;
}

export const HOLIDAY_STALE_DAYS = 30;

/** 공휴일을 새로 받을 때가 됐으면 알릴 문구를 돌려준다. */
export function holidayNotice(holidaysAt: number, now: number) {
  if (!holidaysAt) return '공휴일을 아직 받지 않았습니다';
  const days = Math.floor((now - holidaysAt) / DAY);
  return days > HOLIDAY_STALE_DAYS ? `공휴일을 받은 지 ${days}일이 지났습니다` : undefined;
}

/** 내용이 같으면 항상 같은 UUID 가 나온다. 그래서 여러 번 계산해도 중복 예약되지 않는다. */
export function stableId(text: string) {
  let hex = '';
  for (let seed = 0; seed < 4; seed++) {
    let h = 0x811c9dc5 ^ Math.imul(seed + 1, 0x9e3779b1);
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    hex += ((h ^ (h >>> 16)) >>> 0).toString(16).padStart(8, '0');
  }
  const v = (hex.slice(0, 12) + '5' + hex.slice(13, 16) + 'a' + hex.slice(17)).toUpperCase();
  return `${v.slice(0, 8)}-${v.slice(8, 12)}-${v.slice(12, 16)}-${v.slice(16, 20)}-${v.slice(20)}`;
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

/** 하루 안에 울린 알람. 가장 최근 것이 앞에 온다. */
export const justRang = (alarms: Alarm[], holidays: DayOff[], personal: DayOff[], snoozes: Reservation[], now: number) =>
  [...toReservations(occurrences(alarms, holidays, personal, now - DAY, 2)), ...snoozes]
    .filter((r) => r.at <= now && r.at > now - DAY)
    .sort((a, b) => b.at - a.at);

/** 다시 알림 한 번. 정한 간격 뒤에 울리고 남은 횟수가 하나 준다. */
export function snoozeNext(r: Reservation, now: number): Reservation {
  const at = now + r.snoozeMinutes * 60_000;
  return { ...r, id: stableId(`${r.id}|${at}`), at, snoozeLeft: r.snoozeLeft < 0 ? r.snoozeLeft : r.snoozeLeft - 1 };
}

/** 알람을 끄거나 고치거나 지웠으면 그 알람의 다시 알림도 버린다. */
export const keepSnoozes = (snoozes: Reservation[], before: Alarm[], after: Alarm[]) => {
  const text = (list: Alarm[], id: string) => JSON.stringify(list.find((a) => a.id === id));
  return snoozes.filter((s) => text(after, s.alarmId) !== undefined && text(before, s.alarmId) === text(after, s.alarmId));
};

/** 이미 잡힌 예약과 비교해 취소할 것과 새로 잡을 것만 고른다. */
export function diff(wanted: Reservation[], existing: Existing[], now: number) {
  const want = new Set(wanted.map((r) => r.id));
  const have = new Set(existing.map((e) => e.id.toUpperCase()));
  return {
    // 울리는 중이거나 막 울리려는(시각이 된) 알람은 건드리지 않는다.
    cancel: existing
      .filter((e) => e.state === 'scheduled' && !(e.at! <= now) && !want.has(e.id.toUpperCase()))
      .map((e) => e.id),
    add: wanted.filter((r) => !have.has(r.id)),
  };
}

export type Device = {
  list(): Promise<Existing[]>;
  /** 기기 한도에 걸리면 false */
  schedule(r: Reservation): Promise<boolean>;
  cancel(id: string): Promise<void>;
};

/** 예약을 맞춘다. 한도에 걸리면 가까운 날짜를 남기고, 어디까지 예약됐는지 돌려준다. */
export async function applyPlan(device: Device, wanted: Reservation[], now: number, days = HORIZON_DAYS) {
  const existing = await device.list();
  const { cancel, add } = diff(wanted, existing, now);
  for (const id of cancel) await device.cancel(id);

  const have = new Set(existing.map((e) => e.id.toUpperCase()));
  const kept = wanted.filter((r) => have.has(r.id)); // 시간순
  const dropped: Reservation[] = [];
  let error: string | undefined;
  let full = false;
  for (const r of add) {
    let ok = false;
    try {
      ok = !full && (await device.schedule(r));
    } catch (e) {
      // 하나가 실패해도 나머지는 계속 예약한다.
      error = e instanceof Error ? e.message : String(e);
      dropped.push(r);
      continue;
    }
    while (!ok && kept.length && kept[kept.length - 1].at > r.at) {
      const far = kept.pop()!;
      await device.cancel(far.id);
      dropped.push(far);
      ok = await device.schedule(r);
    }
    if (!ok) {
      full = true;
      dropped.push(r);
    }
  }
  const coveredUntil = dropped.length ? Math.min(...dropped.map((r) => r.at)) : now + days * DAY;
  return { coveredUntil, limited: full || (dropped.length > 0 && !error), count: wanted.length - dropped.length, error };
}

/** 예약이 바닥나기 전에 "앱을 열어 주세요"를 보낼 시각 (저녁 8시). */
export function reminderAt(coveredUntil: number, now: number) {
  const at = kstTime(kstDate(coveredUntil - WARN_BEFORE_DAYS * DAY), 20, 0);
  return at > now ? at : now + 3_600_000;
}
