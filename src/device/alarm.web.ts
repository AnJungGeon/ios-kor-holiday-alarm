import type { Device } from '../core/booking.ts';
import type { Existing } from '../core/types.ts';
import type { SyncStatus } from '../state/store';

export const permission = async (_ask: boolean) => (localStorage.getItem('preview') ?? 'unsupported') as SyncStatus['permission'];
const held = new Map<string, Existing>();
export const device: Device = {
  list: async () => [...held.values()].map((e) => ({ ...e, state: e.at! <= Date.now() ? 'alerting' : 'scheduled' })),
  schedule: async (r) => !!held.set(r.id, { id: r.id, state: 'scheduled', at: r.at }),
  cancel: async (id) => void held.delete(id),
};
export const stop = async (id: string) => void held.delete(id);
