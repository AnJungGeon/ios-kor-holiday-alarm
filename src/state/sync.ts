import { applyPlan } from '../core/booking.ts';
import { DAY, kstDate } from '../core/date.ts';
import { fetchHolidays } from '../core/holidays.ts';
import { occurrences, toReservations } from '../core/schedule.ts';
import { justRang, keepSnoozes, snoozeNext } from '../core/snooze.ts';
import type { Reservation } from '../core/types.ts';
import { device, permission, stop } from '../device/alarm';
import { askReminderPermission, setReminder } from '../device/reminder';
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
    setState({ status: { permission: getState().status.permission, error: message(e) } });
  }
}

let queue = Promise.resolve();
export const sync = (ask = false) => (queue = queue.then(() => run(ask)));

export function update(patch: Partial<Pick<State, 'alarms' | 'personal'>>) {
  const { alarms, snoozes } = getState();
  setState({ ...patch, snoozes: keepSnoozes(snoozes, alarms, patch.alarms ?? alarms), seenAt: Date.now() });
  return sync(true);
}

async function snoozeOne(r: Reservation) {
  const { snoozes, seenAt } = getState();
  const now = Date.now();
  const next = snoozeNext(r, now);
  setState({ snoozes: [...snoozes.filter((s) => s.at > now - DAY), next], seenAt: now });
  await run(false);
  const list = await device.list().catch(() => []);
  if (!list.some((e) => e.id.toUpperCase() === next.id)) return setState({ snoozes, seenAt });
  if (list.some((e) => e.id.toUpperCase() === r.id && e.state === 'alerting')) await stop(r.id);
}

export const snooze = (r: Reservation) => (queue = queue.then(() => snoozeOne(r)).catch(console.warn));

export function cancelSnooze(id: string) {
  setState({ snoozes: getState().snoozes.filter((s) => s.id !== id) });
  return sync();
}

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
    .catch(console.warn)
    .then(() => run(false));
  await queue;
  return snoozed;
}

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
