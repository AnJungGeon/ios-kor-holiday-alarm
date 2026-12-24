import { Pressable, StyleSheet, Text } from 'react-native';
import { useColors } from '../theme';

export function Button({ label, onPress, color, disabled }: { label: string; onPress: () => void; color?: string; disabled?: boolean }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} hitSlop={8}
      style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', paddingHorizontal: 8, opacity: disabled ? 0.35 : pressed ? 0.5 : 1 })}>
      <Text style={{ fontSize: 17, fontWeight: '600', color: color ?? c.tint }}>{label}</Text>
    </Pressable>
  );
}

export function MainButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.main, { backgroundColor: c.fill, opacity: disabled ? 0.45 : pressed ? 0.75 : 1 }]}>
      <Text style={{ fontSize: 17, fontWeight: '700', color: c.onFill }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  main: { minHeight: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
});
