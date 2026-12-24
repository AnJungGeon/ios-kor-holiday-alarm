import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Alarm } from '../core/types.ts';
import { ampm, clockText, daysText, timeText } from '../format';
import { saveAlarm } from '../state/actions';
import { useColors } from '../theme';
import { Toggle } from './Toggle';

export function AlarmRow({ a }: { a: Alarm }) {
  const c = useColors();
  const ink = a.enabled ? c.text : c.sub;
  const sub = [a.label || '알람', daysText(a.weekdays), !a.skipHolidays && '공휴일에도 울림'].filter(Boolean).join(', ');
  return (
    <View style={[styles.row, { borderColor: c.line }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${timeText(a)}, ${sub}, 수정`} onPress={() => router.push({ pathname: '/edit', params: { id: a.id } })}
        style={({ pressed }) => ({ flex: 1, paddingVertical: 12, opacity: pressed ? 0.5 : 1 })}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Text maxFontSizeMultiplier={1.3} style={{ fontSize: 26, fontWeight: '300', color: ink }}>{ampm(a)}</Text>
          <Text maxFontSizeMultiplier={1.3} style={{ fontSize: 54, lineHeight: 62, fontWeight: '300', letterSpacing: -1, fontVariant: ['tabular-nums'], color: ink }}>{clockText(a)}</Text>
        </View>
        <Text style={{ fontSize: 15, lineHeight: 21, color: ink }}>{sub}</Text>
      </Pressable>
      <Toggle label={`${timeText(a)} 알람`} value={a.enabled} onChange={(enabled) => saveAlarm({ ...a, enabled })} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: StyleSheet.hairlineWidth },
});
