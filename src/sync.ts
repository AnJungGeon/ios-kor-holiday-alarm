import { fetchHolidays } from './core/holidays.ts';
import { applyPlan, DAY, justRang, keepSnoozes, kstDate, occurrences, snoozeNext, toReservations, type Reservation } from './core/schedule.ts';
import { device, permission, stop } from './device';
import { askReminderPermission, setReminder } from './reminder';
import { getState, setState, type State } from './store';

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

async function run(ask: boolean) {
  try {
    const allowed = await permission(ask);
    if (allowed !== 'authorized') return setState({ status: { permission: allowed } });
    if (ask) await askReminderPermission();
    const { alarms, holidays, personal, snoozes } = getState();
    const now = Date.now();
    const plan = [...toReservations(occurrences(alarms, holidays, personal, now)), ...snoozes.filter((s) => s.at > now)].sort((a, b) => a.at - b.at);
    const result = await applyPlan(device, plan, now);
    setState({ status: { permission: allowed, ...result } });
    await setReminder(plan.length ? result.coveredUntil : undefined);
  } catch (e) {
    // 어디까지 예약됐는지 알 수 없으므로 coveredUntil 은 남기지 않는다.
    setState({ status: { permission: getState().status.permission, error: message(e) } });
  }
}

// 화면과 백그라운드에서 동시에 불려도 한 번에 하나씩만 예약을 고친다.
let queue = Promise.resolve();
export const sync = (ask = false) => (queue = queue.then(() => run(ask)));

/** 설정을 저장하고 예약을 다시 맞춘다. */
export function update(patch: Partial<Pick<State, 'alarms' | 'personal'>>) {
  const { alarms, snoozes } = getState();
  // 방금 만든 알람을 이미 울린 것으로 보지 않도록 seenAt 도 옮긴다.
  setState({ ...patch, snoozes: keepSnoozes(snoozes, alarms, patch.alarms ?? alarms), seenAt: Date.now() });
  return sync(true);
}

async function snoozeOne(r: Reservation) {
  const { snoozes, seenAt } = getState();
  const now = Date.now();
  const next = snoozeNext(r, now);
  setState({ snoozes: [...snoozes.filter((s) => s.at > now - DAY), next], seenAt: now });
  await run(false);
  // 다음 알람이 실제로 맞춰졌을 때만 지금 소리를 끈다. 실패하면 계속 울리게 둔다.
  const list = await device.list().catch(() => []);
  if (!list.some((e) => e.id.toUpperCase() === next.id)) return setState({ snoozes, seenAt });
  if (list.some((e) => e.id.toUpperCase() === r.id && e.state === 'alerting')) await stop(r.id);
}

/** 화면에서 "다시 알림"을 눌렀을 때 */
export const snooze = (r: Reservation) => (queue = queue.then(() => snoozeOne(r)).catch(console.warn));

/** 기다리는 다시 알림을 취소한다. */
export function cancelSnooze(id: string) {
  setState({ snoozes: getState().snoozes.filter((s) => s.id !== id) });
  return sync();
}

/** 앱이 열릴 때 부른다. 울리는 알람이 있으면 "다시 알림"을 누른 것으로 보고 다음 알람을 맞춘다. */
export async function opened() {
  let snoozed = false;
  queue = queue
    .then(async () => {
      const ringing = new Set((await device.list()).filter((e) => e.state === 'alerting').map((e) => e.id.toUpperCase()));
      const { alarms, holidays, personal, snoozes } = getState();
      for (const r of justRang(alarms, holidays, personal, snoozes, Date.now())) {
        if (!ringing.has(r.id) || r.snoozeLeft === 0) continue;
        await snoozeOne(r);
        snoozed = true;
      }
    })
    .catch(console.warn) // 권한이 없으면 목록을 읽지 못한다. 상태는 아래 run 이 알린다.
    .then(() => run(false));
  await queue;
  return snoozed;
}

/** 공휴일을 새로 받고 예약을 맞춘다. 인터넷은 여기서만 쓰고, 버튼을 누를 때만 부른다. 실패하면 기존 공휴일을 그대로 쓴다. */
export async function refresh() {
  try {
    const now = Date.now();
    const holidays = await fetchHolidays(Number(kstDate(now).slice(0, 4)));
    setState({ holidays, holidaysAt: now, holidayError: undefined });
  } catch (e) {
    setState({ holidayError: message(e) });
  }
  await sync();
}
