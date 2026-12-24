import { NativeTabs } from 'expo-router/native-tabs';
import { Platform } from 'react-native';
import { useColors } from '../../ui';

export default function Tabs() {
  const c = useColors();
  // 브라우저 탭은 기본이 어두운 색이라 화면 색에 맞춘다. 아이폰은 시스템 모양을 그대로 쓴다.
  const web = Platform.OS === 'web' ? { backgroundColor: c.card, indicatorColor: c.soft, labelStyle: { color: c.sub } } : null;
  return (
    <NativeTabs tintColor={c.tint} {...web}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon sf="alarm.fill" />
        <NativeTabs.Trigger.Label>알람</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="plan">
        <NativeTabs.Trigger.Icon sf="calendar" />
        <NativeTabs.Trigger.Label>달력</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="holidays">
        <NativeTabs.Trigger.Icon sf="beach.umbrella.fill" />
        <NativeTabs.Trigger.Label>휴일</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
