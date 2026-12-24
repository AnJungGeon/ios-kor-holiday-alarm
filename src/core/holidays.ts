import { addDays, DAY, isDate } from './date.ts';
import type { DayOff } from './types.ts';

export const HOLIDAY_URL =
  'https://calendar.google.com/calendar/ical/ko.south_korea%23holiday%40group.v.calendar.google.com/public/basic.ics';

const unescape = (s: string) => s.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1').trim();
const toDate = (s = '') => s.replace(/^(\d{4})(\d{2})(\d{2}).*$/, '$1-$2-$3');

export function parseHolidays(ics: string, thisYear: number): DayOff[] {
  if (!ics.startsWith('BEGIN:VCALENDAR') || !ics.includes('END:VCALENDAR')) {
    throw new Error('공휴일 달력 형식이 아닙니다.');
  }
  const out: DayOff[] = [];
  const text = ics.replace(/\r?\n[ \t]/g, '');
  for (const block of text.split('BEGIN:VEVENT').slice(1)) {
    const field = (key: string) => block.match(new RegExp(`^${key}(?:;[^:\\r\\n]*)?:(.*)$`, 'm'))?.[1]?.trim();
    if (!unescape(field('DESCRIPTION') ?? '').startsWith('공휴일')) continue;
    const start = toDate(field('DTSTART'));
    if (!isDate(start)) continue;
    const endField = toDate(field('DTEND'));
    const end = isDate(endField) && endField > start ? endField : addDays(start, 1);
    const name = unescape(field('SUMMARY') ?? '공휴일').replace(/^쉬는 날 (.+)$/, '$1 대체공휴일');
    for (let d = start; d < end; d = addDays(d, 1)) out.push({ date: d, name });
  }
  if (out.filter((h) => h.date.startsWith(`${thisYear}-`)).length < 10) {
    throw new Error('공휴일 데이터가 비어 있거나 부족합니다.');
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export async function fetchHolidays(thisYear: number): Promise<DayOff[]> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 15_000);
  try {
    let text: string;
    try {
      const res = await fetch(HOLIDAY_URL, { signal: abort.signal });
      if (!res.ok) throw new Error(String(res.status), { cause: 'status' });
      text = await res.text();
    } catch (e) {
      if (abort.signal.aborted) throw new Error('15초 안에 응답이 오지 않았습니다.');
      if (e instanceof Error && e.cause === 'status') throw new Error(`구글 캘린더가 오류를 돌려줬습니다. (${e.message})`);
      throw new Error('인터넷 연결을 확인해 주세요.');
    }
    return parseHolidays(text, thisYear);
  } finally {
    clearTimeout(timer);
  }
}

export const HOLIDAY_STALE_DAYS = 30;

export function holidayNotice(holidaysAt: number, now: number) {
  if (!holidaysAt) return '공휴일을 아직 받지 않았습니다';
  const days = Math.floor((now - holidaysAt) / DAY);
  return days > HOLIDAY_STALE_DAYS ? `공휴일을 받은 지 ${days}일이 지났습니다` : undefined;
}
