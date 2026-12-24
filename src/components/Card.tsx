import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useColors } from '../theme';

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

const styles = StyleSheet.create({
  cardTitle: { fontSize: 17, fontWeight: '700', marginLeft: 4, marginBottom: 10 },
  card: { borderRadius: 24, overflow: 'hidden' },
  note: { fontSize: 13, lineHeight: 19, marginHorizontal: 4, marginTop: 10 },
  row: { flexDirection: 'row', alignItems: 'center', marginLeft: 20, paddingRight: 20, minHeight: 52, gap: 12 },
});
