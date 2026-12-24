import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyPlan, diff, reminderAt, type Device } from './booking.ts';
import { addDays, dateRange, DAY, isDate, kstDate, kstTime, monthCells, weekday } from './date.ts';
import { groupDays, mergeDays } from './daysOff.ts';
import { holidayNotice } from './holidays.ts';
import { stableId } from './id.ts';
import { dayMarks, occurrences, toReservations } from './schedule.ts';
import { justRang, keepSnoozes, snoozeNext } from './snooze.ts';
import type { Alarm, Existing, Reservation } from './types.ts';

const base: Alarm = {
  id: 'a', label: '출근', hour: 7, minute: 0, weekdays: [1, 2, 3, 4, 5],
  enabled: true, skipHolidays: true, snoozeMinutes: 9, sound: 'default',
};
const at = (d: string, h = 0, m = 0) => kstTime(d, h, m);
const rung = (list: ReturnType<typeof occurrences>) => list.filter((o) => !o.skip).map((o) => o.date);

test('한국 날짜는 UTC 15시에 넘어간다', () => {
  assert.equal(kstDate(Date.parse('2026-12-31T14:59:59Z')), '2026-12-31');
  assert.equal(kstDate(Date.parse('2026-12-31T15:00:00Z')), '2027-01-01');
  assert.equal(new Date(at('2027-01-04', 7)).toISOString(), '2027-01-03T22:00:00.000Z');
});

test('날짜 더하기·요일·형식 검사', () => {
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(weekday('2026-12-25'), 5);
  assert.ok(isDate('2028-02-29'));
  assert.ok(!isDate('2027-02-29'));
  assert.ok(!isDate('2027-2-1'));
});

test('공휴일과 주말을 빼고 사유를 남긴다', () => {
  const list = occurrences([base], [{ date: '2026-12-25', name: '크리스마스' }], [], at('2026-12-24', 6), 5);
  assert.deepEqual(rung(list), ['2026-12-24', '2026-12-28']);
  assert.equal(list.find((o) => o.date === '2026-12-25')?.skip, '크리스마스');
});

test('대체공휴일·임시공휴일도 날짜만 있으면 똑같이 뺀다', () => {
  const hs = [{ date: '2026-08-17', name: '쉬는 날 광복절' }, { date: '2026-08-18', name: '임시공휴일' }];
  assert.deepEqual(rung(occurrences([base], hs, [], at('2026-08-16'), 4)), ['2026-08-19']);
});

test('공휴일 제외를 꺼도 내 휴가는 뺀다', () => {
  const a = { ...base, skipHolidays: false };
  const list = occurrences([a], [{ date: '2026-12-25', name: '크리스마스' }], [{ date: '2026-12-24', name: '연차' }], at('2026-12-24'), 2);
  assert.deepEqual(rung(list), ['2026-12-25']);
  assert.equal(list[0].skip, '연차');
});

test('같은 날 이름이 둘이면 함께 보여 주고, 빈 이름도 제외로 본다', () => {
  const hs = [{ date: '2025-05-05', name: '부처님오신날' }, { date: '2025-05-05', name: '어린이날' }];
  assert.equal(occurrences([base], hs, [], at('2025-05-05'), 1)[0].skip, '부처님오신날, 어린이날');
  assert.equal(toReservations(occurrences([base], [], [{ date: '2025-05-05', name: '' }], at('2025-05-05'), 1)).length, 0);
});

test('이미 지난 시각과 꺼진 알람은 넣지 않는다', () => {
  assert.deepEqual(rung(occurrences([base], [], [], at('2026-12-24', 7), 2)), ['2026-12-25']);
  assert.deepEqual(occurrences([{ ...base, enabled: false }], [], [], at('2026-12-24'), 7), []);
});

test('같은 설정은 같은 id, 바뀌면 다른 id, 형식은 UUID', () => {
  const occ = occurrences([base], [], [], at('2026-12-24'), 60);
  const ids = toReservations(occ).map((r) => r.id);
  assert.deepEqual(ids, toReservations(occ).map((r) => r.id));
  assert.equal(new Set(ids).size, ids.length);
  assert.match(ids[0], /^[0-9A-F]{8}-[0-9A-F]{4}-5[0-9A-F]{3}-A[0-9A-F]{3}-[0-9A-F]{12}$/);
  const changed = toReservations(occurrences([{ ...base, snoozeMinutes: 5 }], [], [], at('2026-12-24'), 60));
  assert.ok(!ids.includes(changed[0].id));
  const many = new Set(Array.from({ length: 20000 }, (_, i) => stableId(`a|${i}`)));
  assert.equal(many.size, 20000);
});

test('울리는 중이거나 막 울리려는 알람은 취소하지 않는다', () => {
  const d = diff([], [{ id: 'X', state: 'alerting' }, { id: 'Y', state: 'countdown' }, { id: 'Z', state: 'scheduled', at: 2000 }, { id: 'W', state: 'scheduled', at: 1000 }], 1000);
  assert.deepEqual(d.cancel, ['Z']);
});

function fake(limit: number) {
  const store = new Map<string, Reservation>();
  const device: Device = {
    list: async (): Promise<Existing[]> => [...store.keys()].map((id) => ({ id: id.toLowerCase(), state: 'scheduled' })),
    schedule: async (r) => (store.size >= limit ? false : (store.set(r.id, r), true)),
    cancel: async (id) => void store.delete(id.toUpperCase()),
  };
  return { store, device };
}

test('두 번 맞춰도 중복되지 않고, 공휴일이 추가되면 그날만 취소된다', async () => {
  const now = at('2026-12-24');
  const { store, device } = fake(999);
  const plan = (hs: { date: string; name: string }[]) => toReservations(occurrences([base], hs, [], now, 14));
  await applyPlan(device, plan([]), now, 14);
  const before = store.size;
  await applyPlan(device, plan([]), now, 14);
  assert.equal(store.size, before);
  await applyPlan(device, plan([{ date: '2026-12-28', name: '임시공휴일' }]), now, 14);
  assert.equal(store.size, before - 1);
  assert.ok(![...store.values()].some((r) => kstDate(r.at) === '2026-12-28'));
});

test('기기 한도에 걸리면 가까운 날짜를 남긴다', async () => {
  const now = at('2026-12-24');
  const { store, device } = fake(5);
  const one = toReservations(occurrences([base], [], [], now, 14));
  const first = await applyPlan(device, one, now, 14);
  assert.ok(first.limited);
  assert.equal(first.coveredUntil, one[5].at);
  const two = toReservations(occurrences([base, { ...base, id: 'b', hour: 6 }], [], [], now, 14));
  const second = await applyPlan(device, two, now, 14);
  assert.deepEqual([...store.keys()].sort(), two.slice(0, 5).map((r) => r.id).sort());
  assert.equal(second.coveredUntil, two[5].at);
});

test('예약이 끝나기 7일 전 저녁 8시에 알리고, 이미 지났으면 1시간 뒤에 알린다', () => {
  const now = at('2026-12-24', 9);
  assert.equal(reminderAt(now + 60 * DAY, now), at('2027-02-15', 20));
  assert.equal(reminderAt(now + 2 * DAY, now), now + 3_600_000);
});

test('하나가 실패해도 나머지는 예약하고 오류를 알린다', async () => {
  const now = at('2026-12-24');
  const { store, device } = fake(999);
  const plan = toReservations(occurrences([base], [], [], now, 14));
  const bad: Device = { ...device, schedule: async (r) => { if (r.id === plan[1].id) throw new Error('실패'); return device.schedule(r); } };
  const result = await applyPlan(bad, plan, now, 14);
  assert.equal(store.size, plan.length - 1);
  assert.equal(result.error, '실패');
  assert.equal(result.limited, false);
  assert.equal(result.coveredUntil, plan[1].at);
});

test('여러 날 휴가는 양 끝을 포함하고, 이어진 같은 이름끼리만 묶는다', () => {
  assert.deepEqual(dateRange('2026-12-31', '2027-01-02'), ['2026-12-31', '2027-01-01', '2027-01-02']);
  assert.deepEqual(dateRange('2027-01-02', '2027-01-01'), []);
  const days = [
    ...dateRange('2026-12-31', '2027-01-02').map((date) => ({ date, name: '휴가' })),
    { date: '2027-01-03', name: '병원' },
    { date: '2027-01-05', name: '병원' },
  ];
  assert.deepEqual(groupDays(days), [
    { start: '2026-12-31', end: '2027-01-02', name: '휴가' },
    { start: '2027-01-03', end: '2027-01-03', name: '병원' },
    { start: '2027-01-05', end: '2027-01-05', name: '병원' },
  ]);
});

test('달력 칸은 일요일부터 시작하고 7의 배수다', () => {
  const dec = monthCells('2026-12');
  assert.deepEqual(dec.slice(0, 3), [null, null, '2026-12-01']);
  assert.equal(dec.length, 35);
  assert.equal(monthCells('2026-02').length, 28);
  assert.equal(monthCells('2028-02').filter(Boolean).length, 29);
});

test('날짜 표시: 예약됨·예약 안 됨·쉼·섞임을 구분한다', () => {
  const always = { ...base, id: 'b', hour: 9, skipHolidays: false };
  const hs = [{ date: '2026-12-25', name: '크리스마스' }];
  const now = at('2026-12-24');
  const marks = dayMarks(occurrences([base], hs, [], now, 5), at('2026-12-28'), '2027-02-21');
  assert.deepEqual([...marks], [
    ['2026-12-24', { state: 'ring', partial: false }],
    ['2026-12-25', { state: 'off', partial: false }],
    ['2026-12-28', { state: 'pending', partial: false }],
  ]);
  const both = dayMarks(occurrences([base, always], hs, [], now, 2), at('2027-01-01'), '2027-02-21');
  assert.deepEqual(both.get('2026-12-25'), { state: 'ring', partial: true });
  assert.deepEqual(both.get('2026-12-24'), { state: 'ring', partial: false });
  assert.equal(dayMarks(occurrences([base, always], [], [], now, 1), at('2026-12-24', 8), '2027-02-21').get('2026-12-24')?.state, 'pending');
});

test('60일보다 뒤인 달도 예정과 공휴일을 보여 준다', () => {
  const now = at('2026-12-24');
  const list = occurrences([base], [{ date: '2027-05-05', name: '어린이날' }], [], now, 31, '2027-05-01');
  const marks = dayMarks(list, at('2027-02-21'), '2027-02-21');
  assert.equal(marks.get('2027-05-04')?.state, 'later');
  assert.equal(marks.get('2027-05-05')?.state, 'off');
  assert.equal(marks.has('2027-05-01'), false);
  assert.equal([...marks.keys()].at(-1), '2027-05-31');
});

test('공휴일을 받은 적이 없거나 30일이 넘으면 알린다', () => {
  const now = at('2026-12-24');
  assert.ok(holidayNotice(0, now));
  assert.equal(holidayNotice(now - 30 * DAY, now), undefined);
  assert.match(holidayNotice(now - 31 * DAY, now)!, /31일/);
});

test('다시 알림은 간격만큼 뒤에 울리고 횟수를 다 쓰면 버튼이 없어진다', () => {
  const now = at('2026-12-24', 7, 1);
  const [rang] = justRang([{ ...base, snoozeLimit: 3 }], [], [], [], now);
  assert.equal(rang.at, at('2026-12-24', 7));
  const one = snoozeNext(rang, now);
  assert.equal(one.at, now + 9 * 60_000);
  const three = snoozeNext(snoozeNext(one, one.at), one.at);
  assert.deepEqual([rang, one, three].map((r) => r.snoozeLeft), [3, 2, 0]);
  assert.notEqual(one.id, rang.id);
  const [endless] = justRang([base], [], [], [], now);
  assert.equal(snoozeNext(endless, now).snoozeLeft, -1);
  assert.equal(toReservations(occurrences([{ ...base, snoozeMinutes: 0, snoozeLimit: 3 }], [], [], now))[0].snoozeLeft, 0);
});

test('울린 알람은 자정을 넘겨도 찾고, 쉬는 날과 아직 안 울린 알람은 빼고, 다시 알림도 찾는다', () => {
  const late = { ...base, hour: 23, minute: 58 };
  assert.equal(justRang([late], [], [], [], at('2026-12-25', 0, 3))[0].at, at('2026-12-24', 23, 58));
  assert.equal(justRang([base], [{ date: '2026-12-24', name: '휴일' }], [], [], at('2026-12-24', 7, 1)).length, 0);
  const next = snoozeNext(justRang([base], [], [], [], at('2026-12-24', 7, 1))[0], at('2026-12-24', 7, 1));
  assert.notEqual(justRang([base], [], [], [next], at('2026-12-24', 7, 5))[0].id, next.id);
  assert.equal(justRang([base], [], [], [next], at('2026-12-24', 7, 11))[0].id, next.id);
});

test('알람을 끄거나 고치거나 지우면 다시 알림도 버리고, 다른 알람을 고칠 때는 둔다', () => {
  const now = at('2026-12-24', 7, 1);
  const list = [snoozeNext(justRang([base], [], [], [], now)[0], now)];
  const other = { ...base, id: 'b' };
  assert.equal(keepSnoozes(list, [base, other], [base, { ...other, hour: 9 }]).length, 1);
  assert.equal(keepSnoozes(list, [base], [{ ...base, enabled: false }]).length, 0);
  assert.equal(keepSnoozes(list, [base], []).length, 0);
});

test('휴일을 더하면 날짜순이 되고, 같은 날은 새 이름으로 바뀐다', () => {
  const old = [{ date: '2026-12-28', name: '휴가' }, { date: '2026-12-30', name: '병원' }];
  assert.deepEqual(mergeDays(old, [{ date: '2026-12-30', name: '여행' }, { date: '2026-12-29', name: '여행' }]), [
    { date: '2026-12-28', name: '휴가' }, { date: '2026-12-29', name: '여행' }, { date: '2026-12-30', name: '여행' },
  ]);
});
