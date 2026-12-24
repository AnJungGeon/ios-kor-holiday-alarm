import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useColors } from '../theme';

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

const styles = StyleSheet.create({
  notice: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 16, minHeight: 52, marginBottom: 12 },
  badge: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
