// 브라우저에서 화면만 볼 때 쓴다. 실제 알람은 예약되지 않는다.
// 예약된 모습을 보려면 개발자 도구에서 localStorage.preview = 'authorized' 로 두고 새로 고친다.
import type { Device, Existing } from './core/schedule.ts';
import type { SyncStatus } from './store';

export const permission = async (_ask: boolean) => (localStorage.getItem('preview') ?? 'unsupported') as SyncStatus['permission'];
const held = new Map<string, Existing>();
export const device: Device = {
  // 시각이 지나면 멈출 때까지 울리는 것으로 친다.
  list: async () => [...held.values()].map((e) => ({ ...e, state: e.at! <= Date.now() ? 'alerting' : 'scheduled' })),
  schedule: async (r) => !!held.set(r.id, { id: r.id, state: 'scheduled', at: r.at }),
  cancel: async (id) => void held.delete(id),
};
export const stop = async (id: string) => void held.delete(id);
