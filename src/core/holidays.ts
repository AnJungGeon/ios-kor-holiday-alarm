import { addDays, isDate, type DayOff } from './schedule.ts';

// 구글이 공개하는 "대한민국의 휴일" 캘린더. 키와 로그인이 필요 없다.
export const HOLIDAY_URL =
  'https://calendar.google.com/calendar/ical/ko.south_korea%23holiday%40group.v.calendar.google.com/public/basic.ics';

const unescape = (s: string) => s.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1').trim();
const toDate = (s = '') => s.replace(/^(\d{4})(\d{2})(\d{2}).*$/, '$1-$2-$3');

/** 달력 글자를 읽어 쉬는 날만 고른다. 식목일 같은 "기념일"은 뺀다. 이상한 응답이면 오류를 낸다. */
export function parseHolidays(ics: string, thisYear: number): DayOff[] {
  if (!ics.startsWith('BEGIN:VCALENDAR') || !ics.includes('END:VCALENDAR')) {
    throw new Error('공휴일 달력 형식이 아닙니다.');
  }
  const out: DayOff[] = [];
  const text = ics.replace(/\r?\n[ \t]/g, ''); // 긴 줄은 다음 줄로 이어진다
  for (const block of text.split('BEGIN:VEVENT').slice(1)) {
    const field = (key: string) => block.match(new RegExp(`^${key}(?:;[^:\\r\\n]*)?:(.*)$`, 'm'))?.[1]?.trim();
    if (!unescape(field('DESCRIPTION') ?? '').startsWith('공휴일')) continue;
    const start = toDate(field('DTSTART'));
    if (!isDate(start)) continue;
    const endField = toDate(field('DTEND'));
    const end = isDate(endField) && endField > start ? endField : addDays(start, 1); // 끝 날짜는 포함되지 않는다
    const name = unescape(field('SUMMARY') ?? '공휴일').replace(/^쉬는 날 (.+)$/, '$1 대체공휴일');
    for (let d = start; d < end; d = addDays(d, 1)) out.push({ date: d, name });
  }
  // 한국 공휴일은 해마다 15일이 넘는다. 너무 적으면 잘못된 데이터로 보고 기존 것을 지킨다.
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
      throw new Error('인터넷 연결을 확인해 주세요.'); // 엔진마다 다른 영어 문구 대신
    }
    return parseHolidays(text, thisYear);
  } finally {
    clearTimeout(timer);
  }
}
