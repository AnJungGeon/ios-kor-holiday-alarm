import { Pressable, StyleSheet, Text, View } from 'react-native';
import { addDays, monthCells, weekday } from '../core/date.ts';
import type { DayMark } from '../core/types.ts';
import { dateText, DAYS } from '../format';
import { useColors } from '../theme';

export function Calendar({ month, first, picked, marks, offName, onMonth, onPick }: {
  month: string; first: string; picked: string; marks: Map<string, DayMark>;
  offName: (date: string) => string; onMonth: (month: string) => void; onPick: (date: string) => void;
}) {
  const c = useColors();
  const cells = monthCells(month);
  const arrow = (label: string, sign: string, to: string) => {
    const disabled = to < first.slice(0, 7);
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={() => onMonth(to)}
        style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.soft, opacity: disabled ? 0.35 : pressed ? 0.5 : 1 })}>
        <Text style={{ fontSize: 24, lineHeight: 28, color: c.text }}>{sign}</Text>
      </Pressable>
    );
  };

  return (
    <View style={{ padding: 12, paddingBottom: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        {arrow('이전 달', '‹', addDays(`${month}-01`, -1).slice(0, 7))}
        <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: '700', color: c.text }}>{month.slice(0, 4)}년 {Number(month.slice(5))}월</Text>
        {arrow('다음 달', '›', addDays(`${month}-01`, 31).slice(0, 7))}
      </View>
      <WeekHead />
      {Array.from({ length: cells.length / 7 }, (_, w) => (
        <View key={w} style={{ flexDirection: 'row' }}>
          {cells.slice(w * 7, w * 7 + 7).map((d, i) => d === null ? <View key={i} style={{ flex: 1 }} /> : (
            <Pressable key={d} accessibilityRole="button" accessibilityState={{ selected: d === picked }} accessibilityLabel={dayLabel(d, marks.get(d), offName(d))}
              onPress={() => onPick(d)} style={{ flex: 1, paddingTop: 6, paddingBottom: 3, marginTop: 4, borderRadius: 14, backgroundColor: d === picked ? c.soft : 'transparent' }}>
              <Day date={d} kind={marks.get(d)?.state ?? 'none'} partial={marks.get(d)?.partial} red={weekday(d) === 0 || !!offName(d)} today={d === first} faded={d < first} />
            </Pressable>
          ))}
        </View>
      ))}
      <View style={{ paddingHorizontal: 8 }}><Legend kinds={(['ring', 'later', 'off', 'pending'] as const).filter((k) => cells.some((d) => d && marks.get(d)?.state === k))} partial={cells.some((d) => d && marks.get(d)?.partial)} /></View>
    </View>
  );
}

type DotKind = DayMark['state'] | 'none';
const KIND_TEXT = { ring: '울림', later: '예정', pending: '아직 안 맞춰짐', off: '휴일', none: '알람 없음' };

function Day({ date, kind, partial, red, today, faded, size = 36 }: {
  date: string; kind: DotKind; partial?: boolean; red?: boolean; today?: boolean; faded?: boolean; size?: number;
}) {
  const c = useColors();
  const look = {
    ring: { backgroundColor: c.fill },
    later: { backgroundColor: `${c.fill}40` },
    pending: { borderWidth: 2, borderStyle: 'dashed', borderColor: c.tint },
    off: { borderWidth: 2, borderColor: c.red },
    none: null,
  } as const;
  const color = kind === 'ring' ? c.onFill : kind === 'off' || red ? c.red : kind === 'pending' ? c.tint : c.text;
  return (
    <View style={{ alignItems: 'center', opacity: faded ? 0.4 : 1 }}>
      <View style={[{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }, look[kind]]}>
        <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 16, fontWeight: kind === 'none' ? '400' : '700', fontVariant: ['tabular-nums'], color }}>
          {Number(date.slice(8))}
        </Text>
        {partial && <View style={[styles.partial, { backgroundColor: c.red, borderColor: c.card }]} />}
      </View>
      <View style={{ width: 14, height: 3, borderRadius: 2, marginTop: 3, backgroundColor: today ? c.text : 'transparent' }} />
    </View>
  );
}

function dayLabel(date: string, mark: DayMark | undefined, reason?: string) {
  return [dateText(date), KIND_TEXT[mark?.state ?? 'none'], mark?.partial && '일부 알람은 울림', reason].filter(Boolean).join(', ');
}

function WeekHead() {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {DAYS.map((name, d) => (
        <Text key={d} maxFontSizeMultiplier={1.2} style={{ flex: 1, textAlign: 'center', fontSize: 13, fontWeight: '500', color: d === 0 ? c.red : c.sub }}>{name}</Text>
      ))}
    </View>
  );
}

function Legend({ kinds, partial }: { kinds: Exclude<DotKind, 'none'>[]; partial?: boolean }) {
  const c = useColors();
  const box = { width: 14, height: 14, borderRadius: 7 };
  const look = {
    ring: { backgroundColor: c.fill },
    later: { backgroundColor: `${c.fill}40` },
    off: { borderWidth: 2, borderColor: c.red },
    pending: { borderWidth: 2, borderStyle: 'dashed', borderColor: c.tint },
  } as const;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 12 }}>
      {kinds.map((k) => (
        <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={[box, look[k]]} />
          <Text style={{ fontSize: 13, color: c.sub }}>{KIND_TEXT[k]}</Text>
        </View>
      ))}
      {partial && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.red }} />
          <Text style={{ fontSize: 13, color: c.sub }}>일부 알람은 울림</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  partial: { position: 'absolute', top: -2, right: -2, width: 13, height: 13, borderRadius: 7, borderWidth: 2 },
});
