import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { holidayNotice, type Alarm } from '../../core/schedule.ts';
import { SnoozeCard } from '../../SnoozeCard';
import { StatusCard } from '../../StatusCard';
import { useStore } from '../../store';
import { update } from '../../sync';
import { ampm, clockText, daysText, Screen, timeText, Toggle, useColors, useNow } from '../../ui';

export default function Alarms() {
  const c = useColors();
  const { alarms, holidaysAt } = useStore();
  const stale = holidayNotice(holidaysAt, useNow());
  const line = { borderColor: c.line, borderBottomWidth: StyleSheet.hairlineWidth };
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
      {[...alarms].sort((a, b) => a.hour * 60 + a.minute - b.hour * 60 - b.minute).map((a) => <AlarmRow key={a.id} a={a} line={line} />)}
      {stale && (
        <Pressable accessibilityRole="button" onPress={() => router.navigate('/holidays')} style={{ minHeight: 44, justifyContent: 'center', marginTop: 8 }}>
          <Text style={{ fontSize: 13, color: c.sub }}>{stale} ›</Text>
        </Pressable>
      )}
    </Screen>
  );
}

function AlarmRow({ a, line }: { a: Alarm; line: object }) {
  const c = useColors();
  const { alarms } = useStore();
  const ink = a.enabled ? c.text : c.sub;
  const sub = [a.label || '알람', daysText(a.weekdays), !a.skipHolidays && '공휴일에도 울림'].filter(Boolean).join(', ');
  return (
    <View style={[styles.row, line]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${timeText(a)}, ${sub}, 수정`} onPress={() => router.push({ pathname: '/edit', params: { id: a.id } })}
        style={({ pressed }) => ({ flex: 1, paddingVertical: 12, opacity: pressed ? 0.5 : 1 })}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Text maxFontSizeMultiplier={1.3} style={{ fontSize: 26, fontWeight: '300', color: ink }}>{ampm(a)}</Text>
          <Text maxFontSizeMultiplier={1.3} style={{ fontSize: 54, lineHeight: 62, fontWeight: '300', letterSpacing: -1, fontVariant: ['tabular-nums'], color: ink }}>{clockText(a)}</Text>
        </View>
        <Text style={{ fontSize: 15, lineHeight: 21, color: ink }}>{sub}</Text>
      </Pressable>
      <Toggle label={`${timeText(a)} 알람`} value={a.enabled} onChange={(enabled) => update({ alarms: alarms.map((x) => (x.id === a.id ? { ...x, enabled } : x)) })} />
    </View>
  );
}

const styles = StyleSheet.create({
  add: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
