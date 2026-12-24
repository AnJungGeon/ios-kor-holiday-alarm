import * as Notifications from 'expo-notifications';
import { reminderAt } from './core/schedule.ts';

const ID = 'open-app';

export async function askReminderPermission() {
  await Notifications.requestPermissionsAsync();
}

/** 예약이 바닥나기 전에 앱을 열라고 알린다. 앱을 열 때마다 뒤로 미뤄진다. */
export async function setReminder(coveredUntil: number | undefined) {
  await Notifications.cancelScheduledNotificationAsync(ID);
  if (coveredUntil === undefined || !(await Notifications.getPermissionsAsync()).granted) return;
  await Notifications.scheduleNotificationAsync({
    identifier: ID,
    content: { title: '앱을 한 번 열어 주세요', body: '맞춰 둔 알람이 곧 끝납니다. 앱을 열면 다음 알람이 이어서 맞춰집니다.', sound: true },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(reminderAt(coveredUntil, Date.now())) },
  });
}
