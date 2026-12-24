import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { getState } from '../state/store';
import { sync } from '../state/sync';

const TASK = 'sync-alarms';

if (Platform.OS === 'ios') {
  TaskManager.defineTask(TASK, async () => {
    await sync();
    return getState().status.error ? BackgroundTask.BackgroundTaskResult.Failed : BackgroundTask.BackgroundTaskResult.Success;
  });
  BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 12 * 60 }).catch((e) =>
    console.warn('백그라운드 작업을 등록하지 못했습니다.', e),
  );
}
