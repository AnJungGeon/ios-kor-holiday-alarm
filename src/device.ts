import { alarmKit } from '@parastud/wake-alarm-kit';
import { AlarmKitError, AlarmKitErrorCode, AlarmKitManager } from 'react-native-ios-alarmkit';
import type { Device } from './core/schedule.ts';
import type { SyncStatus } from './store';

const kit = AlarmKitManager.shared;

export async function permission(ask: boolean): Promise<SyncStatus['permission']> {
  if (!kit.isSupported) return 'unsupported';
  const now = await kit.getAuthorizationState();
  if (now !== 'notDetermined' || !ask) return now;
  return (await kit.requestAuthorization()) ? 'authorized' : 'denied';
}

export const device: Device = {
  async list() {
    return (await kit.getAlarms()).map((a) => ({
      id: a.id,
      state: a.state,
      at: a.schedule?.type === 'fixed' ? a.schedule.date : undefined,
    }));
  },
  async schedule(r) {
    const sound = r.sound === 'default' ? undefined : r.sound;
    try {
      if (r.snoozeLeft !== 0) {
        // "다시 알림"은 앱을 여는 버튼이다. 앱이 열리면 sync.ts 의 opened 가 다음 알람을 맞춘다.
        await alarmKit.schedule({ id: r.id, timestamp: r.at, title: r.title, stopLabel: '중지', openLabel: '다시 알림', sound });
        return true;
      }
      await kit.schedule(r.id, {
        countdownDuration: { preAlert: 0, postAlert: 0 },
        schedule: { type: 'fixed', date: r.at },
        presentation: {
          alert: {
            title: r.title,
            stopButton: { text: '중지', textColor: '#FFFFFF', systemImageName: 'stop.circle' },
          },
        },
        tintColor: '#FF9500',
        soundName: sound,
      });
      return true;
    } catch (e) {
      if (e instanceof AlarmKitError && e.code === AlarmKitErrorCode.MAXIMUM_LIMIT_REACHED) return false;
      // wake-alarm-kit 은 오류 코드를 주지 않는다. AlarmKit 의 AlarmError 에는 개수 한도 오류 하나뿐이다.
      if (String(e).includes('AlarmError')) return false;
      throw e;
    }
  },
  async cancel(id) {
    await kit.cancel(id);
  },
};

/** 울리는 알람을 멈춘다. */
export const stop = (id: string) => kit.stop(id);
