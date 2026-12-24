import { addDays, kstDate, weekday } from './core/date.ts';
import type { Alarm } from './core/types.ts';

export const DAYS = ['일', '월', '화', '수', '목', '금', '토'];

export function daysText(days: number[]) {
  const key = [...days].sort().join('');
  if (key === '0123456') return '매일';
  if (key === '12345') return '평일';
  if (key === '06') return '주말';
  return [1, 2, 3, 4, 5, 6, 0].filter((d) => days.includes(d)).map((d) => DAYS[d]).join(' ');
}

export const clockText = (a: Pick<Alarm, 'hour' | 'minute'>) => `${a.hour % 12 || 12}:${String(a.minute).padStart(2, '0')}`;
export const ampm = (a: Pick<Alarm, 'hour'>) => (a.hour < 12 ? '오전' : '오후');
export const timeText = (a: Pick<Alarm, 'hour' | 'minute'>) => `${ampm(a)} ${clockText(a)}`;

export function dateText(date: string) {
  const [y, m, d] = date.split('-').map(Number);
  const today = kstDate(Date.now());
  const near = date === today ? '오늘 · ' : date === addDays(today, 1) ? '내일 · ' : '';
  return `${near}${String(y) === today.slice(0, 4) ? '' : `${y}년 `}${m}월 ${d}일 (${DAYS[weekday(date)]})`;
}

export function momentText(ms: number) {
  const d = new Date(ms - Date.parse(`${kstDate(ms)}T00:00:00+09:00`));
  return timeText({ hour: d.getUTCHours(), minute: d.getUTCMinutes() });
}
