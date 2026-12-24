import { Linking, Platform } from 'react-native';
import { kstDate } from './core/schedule.ts';
import { useStore, type SyncStatus } from './store';
import { sync } from './sync';
import { dateText, Notice } from './ui';

/** 알람이 안 울릴 수 있는 상태일 때만 보인다. */
export function StatusCard() {
  const { status, alarms } = useStore();
  if (!alarms.some((a) => a.enabled)) return null;
  if (status.permission === 'unsupported') {
    if (Platform.OS === 'web') return null; // 브라우저 미리보기에서는 당연한 일이라 알리지 않는다
    return <Notice label="이 기기에서는 알람을 맞출 수 없습니다" sub="iOS 26 이상 아이폰이 필요합니다." />;
  }
  if (status.permission === 'denied') {
    return <Notice label="알람 권한이 꺼져 있습니다" sub="눌러서 설정을 열고 알람을 허용해 주세요." onPress={() => Linking.openSettings()} />;
  }
  if (status.permission === 'notDetermined') {
    return <Notice label="알람 권한이 필요합니다" sub="눌러서 허용해 주세요." onPress={() => sync(true)} />;
  }
  if (status.error) {
    return <Notice label="맞추지 못한 알람이 있습니다" sub={`눌러서 다시 시도 · ${status.error}`} onPress={() => sync()} />;
  }
  if (status.limited && status.coveredUntil) {
    return <Notice label={`${dateText(kstDate(status.coveredUntil))} 전까지만 맞춰졌습니다`} sub="아이폰의 알람 개수 한도에 걸렸습니다. 그 전에 앱을 열면 이어서 맞춥니다." />;
  }
  return null;
}

/** 이 시각 전의 알람만 실제로 맞춰져 있다. 모르면 0 */
export const bookedUntil = (s: SyncStatus) => (s.permission === 'authorized' ? (s.coveredUntil ?? 0) : 0);
