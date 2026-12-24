import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fetchHolidays, parseHolidays } from './holidays.ts';

const event = (date: string, name: string, desc = '공휴일', end = '') =>
  `BEGIN:VEVENT\r\nDTSTART;VALUE=DATE:${date}\r\n${end && `DTEND;VALUE=DATE:${end}\r\n`}DESCRIPTION:${desc}\r\nSUMMARY:${name}\r\nEND:VEVENT\r\n`;
const filler = Array.from({ length: 10 }, (_, i) => event(`202611${10 + i}`, `휴일${i}`)).join('');
const cal = (body: string) => `BEGIN:VCALENDAR\r\n${body}END:VCALENDAR\r\n`;

test('공휴일만 읽고 기념일은 뺀다', () => {
  const list = parseHolidays(cal(filler + event('20260405', '식목일', '기념일\\n숨기려면 Goo\r\n gle Calendar') + event('20260603', '지방선거일')), 2026);
  assert.ok(!list.some((h) => h.name === '식목일'));
  assert.deepEqual(list[0], { date: '2026-06-03', name: '지방선거일' });
});

test('"쉬는 날"은 대체공휴일로 바꾸고, 여러 날 일정은 하루씩 푼다', () => {
  const list = parseHolidays(cal(filler + event('20260817', '쉬는 날 광복절') + event('20260924', '추석 연휴', '공휴일', '20260927')), 2026);
  assert.equal(list.find((h) => h.date === '2026-08-17')?.name, '광복절 대체공휴일');
  assert.deepEqual(list.filter((h) => h.name === '추석 연휴').map((h) => h.date), ['2026-09-24', '2026-09-25', '2026-09-26']);
});

test('달력이 아니거나, 잘렸거나, 내용이 부족하면 오류를 낸다', () => {
  assert.throws(() => parseHolidays('<html>오류</html>', 2026));
  assert.throws(() => parseHolidays(cal(filler).replace('END:VCALENDAR', ''), 2026));
  assert.throws(() => parseHolidays(cal(''), 2026));
  assert.throws(() => parseHolidays(cal(filler), 2027));
});

test('받기에 실패하면 이유를 한국어로 알린다', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('Failed to fetch'); });
  await assert.rejects(fetchHolidays(2026), /인터넷 연결/);
  t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));
  await assert.rejects(fetchHolidays(2026), /503/);
  t.mock.method(globalThis, 'fetch', async () => new Response('<html>'));
  await assert.rejects(fetchHolidays(2026), /형식/);
});
