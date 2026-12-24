import { useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, useColorScheme, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { addDays, kstDate, weekday, type Alarm, type DayMark } from './core/schedule.ts';

// 한국 달력의 "빨간 날" 관습: 남색(fill)=울리는 날, 빨강(red)=쉬는 날. 그 밖의 뜻으로는 쓰지 않는다.
const light = {
  bg: '#E9ECF3', card: '#FFFFFF', soft: '#EEF1F8', text: '#141A33', sub: '#5A6280', line: '#D9DEEA',
  tint: '#22327A', fill: '#22327A', onFill: '#FFFFFF', red: '#C4122F',
};
const dark: typeof light = {
  bg: '#0A0D18', card: '#161B2C', soft: '#222942', text: '#EEF1FA', sub: '#A3ACC8', line: '#2B334D',
  tint: '#AFC0FF', fill: '#4A60CC', onFill: '#FFFFFF', red: '#FF8088',
};
export const useColors = () => (useColorScheme() === 'dark' ? dark : light);

/** 화면을 켜 둔 동안에도 남은 시간과 날짜가 맞도록 30초마다 새로 읽는다. */
export function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export const DAYS = ['일', '월', '화', '수', '목', '금', '토'];

export function daysText(days: number[]) {
  const key = [...days].sort().join('');
  if (key === '0123456') return '매일';
  if (key === '12345') return '평일';
  if (key === '06') return '주말';
  return [1, 2, 3, 4, 5, 6, 0].filter((d) => days.includes(d)).map((d) => DAYS[d]).join(' ');
}

export const clockText = (a: Pick<Alarm, 'hour' | 'minute'>) => `${a.hour % 12 || 12}:${String(a.minute).padStart(2, '0')}`;
export const ampm = (a: Pick<Alarm, 'hour'>) => (a.hour < 12 ? '오전' : '오후');
export const timeText = (a: Pick<Alarm, 'hour' | 'minute'>) => `${ampm(a)} ${clockText(a)}`;

export function dateText(date: string) {
  const [y, m, d] = date.split('-').map(Number);
  const today = kstDate(Date.now());
  const near = date === today ? '오늘 · ' : date === addDays(today, 1) ? '내일 · ' : '';
  return `${near}${String(y) === today.slice(0, 4) ? '' : `${y}년 `}${m}월 ${d}일 (${DAYS[weekday(date)]})`;
}

export function Screen({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  const c = useColors();
  const { top } = useSafeAreaInsets();
  // 브라우저에서는 탭이 화면 위에 떠 있어 그만큼 비운다. 아이폰은 탭이 아래에 있다.
  const paddingTop = top + (Platform.OS === 'web' ? 80 : 16);
  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={[styles.screen, title ? { paddingTop } : null]}
      contentInsetAdjustmentBehavior={title ? 'never' : 'automatic'}
      keyboardShouldPersistTaps="handled"
    >
      {title && (
        <View style={styles.head}>
          <Text accessibilityRole="header" style={[styles.title, { color: c.text }]}>{title}</Text>
          {action}
        </View>
      )}
      {children}
    </ScrollView>
  );
}

export function Card({ title, note, children }: { title?: string; note?: string; children: ReactNode }) {
  const c = useColors();
  return (
    <View style={{ marginBottom: 24 }}>
      {title && <Text accessibilityRole="header" style={[styles.cardTitle, { color: c.text }]}>{title}</Text>}
      <View style={[styles.card, { backgroundColor: c.card }]}>{children}</View>
      {note && <Text style={[styles.note, { color: c.sub }]}>{note}</Text>}
    </View>
  );
}

export function Row({ label, sub, left, right, first, onPress }: {
  label: string; sub?: string; left?: ReactNode; right?: ReactNode; first?: boolean; onPress?: () => void;
}) {
  const c = useColors();
  const body = (
    <View style={{ flex: 1, paddingVertical: 12 }}>
      <Text style={{ fontSize: 17, color: c.text }}>{label}</Text>
      {sub ? <Text style={{ fontSize: 14, lineHeight: 20, color: c.sub, marginTop: 2 }}>{sub}</Text> : null}
    </View>
  );
  return (
    <View style={[styles.row, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.line }]}>
      {left}
      {onPress ? <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ flex: 1, opacity: pressed ? 0.5 : 1 })}>{body}</Pressable> : body}
      {right}
    </View>
  );
}

/** 알람 화면 위쪽의 한 줄 알림 */
export function Notice({ label, sub, onPress }: { label: string; sub?: string; onPress?: () => void }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress}
      style={({ pressed }) => [styles.notice, { backgroundColor: c.card, opacity: pressed ? 0.6 : 1 }]}>
      <View style={[styles.badge, { backgroundColor: c.text }]}><Text style={{ fontWeight: '800', color: c.card }}>!</Text></View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15, fontWeight: '600', color: c.text }}>{label}</Text>
        {sub && <Text style={{ fontSize: 13, lineHeight: 18, color: c.sub, marginTop: 2 }}>{sub}</Text>}
      </View>
      {onPress && <Text style={{ fontSize: 20, color: c.sub }}>›</Text>}
    </Pressable>
  );
}

export function Button({ label, onPress, color, disabled }: { label: string; onPress: () => void; color?: string; disabled?: boolean }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} hitSlop={8}
      style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', paddingHorizontal: 8, opacity: disabled ? 0.35 : pressed ? 0.5 : 1 })}>
      <Text style={{ fontSize: 17, fontWeight: '600', color: color ?? c.tint }}>{label}</Text>
    </Pressable>
  );
}

/** 화면에서 가장 중요한 한 가지 동작 */
export function MainButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.main, { backgroundColor: c.fill, opacity: disabled ? 0.45 : pressed ? 0.75 : 1 }]}>
      <Text style={{ fontSize: 17, fontWeight: '700', color: c.onFill }}>{label}</Text>
    </Pressable>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const c = useColors();
  // 브라우저용 스위치는 켜졌을 때 손잡이 색을 따로 받는다.
  const web = Platform.OS === 'web' ? { activeThumbColor: '#FFFFFF' } : null;
  return <Switch accessibilityLabel={label} trackColor={{ true: c.fill, false: Platform.OS === 'web' ? c.line : undefined }} value={value} onValueChange={onChange} {...web} />;
}

export type DotKind = DayMark['state'] | 'none';
const KIND_TEXT = { ring: '울림', pending: '아직 안 맞춰짐', off: '쉼', none: '알람 없음' };

/**
 * 달력의 하루. 색을 못 가려도 구분되게 모양도 다르다:
 * 울림=채운 동그라미, 쉼=실선 테두리, 안 맞춰짐=점선 테두리, 알람 없음=숫자만.
 */
export function Day({ date, kind, partial, red, today, faded, size = 36 }: {
  date: string; kind: DotKind; partial?: boolean; red?: boolean; today?: boolean; faded?: boolean; size?: number;
}) {
  const c = useColors();
  const look = {
    ring: { backgroundColor: c.fill },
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

export function dayLabel(date: string, mark: DayMark | undefined, reason?: string) {
  return [dateText(date), KIND_TEXT[mark?.state ?? 'none'], mark?.partial && '일부 알람만 쉼', reason].filter(Boolean).join(', ');
}

export function WeekHead() {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {DAYS.map((name, d) => (
        <Text key={d} maxFontSizeMultiplier={1.2} style={{ flex: 1, textAlign: 'center', fontSize: 13, fontWeight: '500', color: d === 0 ? c.red : c.sub }}>{name}</Text>
      ))}
    </View>
  );
}

export function Legend({ kinds, partial }: { kinds: Exclude<DotKind, 'none'>[]; partial?: boolean }) {
  const c = useColors();
  const box = { width: 14, height: 14, borderRadius: 7 };
  const look = {
    ring: { backgroundColor: c.fill },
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
          <Text style={{ fontSize: 13, color: c.sub }}>일부 알람만 쉼</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 16, paddingBottom: 120, width: '100%', maxWidth: 560, alignSelf: 'center' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 32, fontWeight: '800', letterSpacing: -0.5 },
  cardTitle: { fontSize: 17, fontWeight: '700', marginLeft: 4, marginBottom: 10 },
  card: { borderRadius: 24, overflow: 'hidden' },
  note: { fontSize: 13, lineHeight: 19, marginHorizontal: 4, marginTop: 10 },
  row: { flexDirection: 'row', alignItems: 'center', marginLeft: 20, paddingRight: 20, minHeight: 52, gap: 12 },
  main: { minHeight: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 16, minHeight: 52, marginBottom: 12 },
  badge: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  partial: { position: 'absolute', top: -2, right: -2, width: 13, height: 13, borderRadius: 7, borderWidth: 2 },
});
