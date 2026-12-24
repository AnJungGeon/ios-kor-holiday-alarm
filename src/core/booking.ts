import { DAY, kstDate, kstTime } from './date.ts';
import { HORIZON_DAYS } from './schedule.ts';
import type { Existing, Reservation } from './types.ts';

export const WARN_BEFORE_DAYS = 7;

export function diff(wanted: Reservation[], existing: Existing[], now: number) {
  const want = new Set(wanted.map((r) => r.id));
  const have = new Set(existing.map((e) => e.id.toUpperCase()));
  return {
    cancel: existing
      .filter((e) => e.state === 'scheduled' && !(e.at! <= now) && !want.has(e.id.toUpperCase()))
      .map((e) => e.id),
    add: wanted.filter((r) => !have.has(r.id)),
  };
}

export type Device = {
  list(): Promise<Existing[]>;
  schedule(r: Reservation): Promise<boolean>;
  cancel(id: string): Promise<void>;
};

export async function applyPlan(device: Device, wanted: Reservation[], now: number, days = HORIZON_DAYS) {
  const existing = await device.list();
  const { cancel, add } = diff(wanted, existing, now);
  for (const id of cancel) await device.cancel(id);

  const have = new Set(existing.map((e) => e.id.toUpperCase()));
  const kept = wanted.filter((r) => have.has(r.id));
  const dropped: Reservation[] = [];
  let error: string | undefined;
  let full = false;
  for (const r of add) {
    let ok = false;
    try {
      ok = !full && (await device.schedule(r));
    } catch (e) {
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

export function reminderAt(coveredUntil: number, now: number) {
  const at = kstTime(kstDate(coveredUntil - WARN_BEFORE_DAYS * DAY), 20, 0);
  return at > now ? at : now + 3_600_000;
}
