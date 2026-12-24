import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';
import { AlarmRow } from '../../components/AlarmRow';
import { Screen } from '../../components/Screen';
import { SnoozeCard } from '../../components/SnoozeCard';
import { StatusCard } from '../../components/StatusCard';
import { holidayNotice } from '../../core/holidays.ts';
import { useStore } from '../../state/store';
import { useColors } from '../../theme';
import { useNow } from '../../useNow';

export default function Alarms() {
  const c = useColors();
  const { alarms, holidaysAt } = useStore();
  const stale = holidayNotice(holidaysAt, useNow());
  return (
    <Screen title="알람" action={
      <Pressable accessibilityRole="button" accessibilityLabel="알람 추가" onPress={() => router.push('/edit')}
        style={({ pressed }) => [styles.add, { backgroundColor: c.card, opacity: pressed ? 0.5 : 1 }]}>
        <Text style={{ fontSize: 28, lineHeight: 32, color: c.tint }}>+</Text>
      </Pressable>
    }>
      <StatusCard />
      <SnoozeCard />
      {alarms.length === 0 && <Text style={{ fontSize: 20, color: c.sub, textAlign: 'center', marginVertical: 120 }}>알람 없음</Text>}
      {[...alarms].sort((a, b) => a.hour * 60 + a.minute - b.hour * 60 - b.minute).map((a) => <AlarmRow key={a.id} a={a} />)}
      {stale && (
        <Pressable accessibilityRole="button" onPress={() => router.navigate('/holidays')} style={{ minHeight: 44, justifyContent: 'center', marginTop: 8 }}>
          <Text style={{ fontSize: 13, color: c.sub }}>{stale} ›</Text>
        </Pressable>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  add: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
