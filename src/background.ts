import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { getState } from './store';
import { sync } from './sync';

const TASK = 'sync-alarms';

// iOS 가 실행 시점을 정하며 실행을 보장하지 않는다. 앱을 열 때 맞추는 것이 기본이고 이건 보조다. 인터넷은 쓰지 않는다.
if (Platform.OS === 'ios') {
  TaskManager.defineTask(TASK, async () => {
    await sync();
    return getState().status.error ? BackgroundTask.BackgroundTaskResult.Failed : BackgroundTask.BackgroundTaskResult.Success;
  });
  BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 12 * 60 }).catch((e) =>
    console.warn('백그라운드 작업을 등록하지 못했습니다.', e),
  );
}
