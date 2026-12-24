import { Pressable, Text, View } from 'react-native';
import { useColors } from '../theme';

export function Choices({ title, label: hint, options, value, onChange }: { title: string; label: string; options: [number, string][]; value: number; onChange: (v: number) => void }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingBottom: 12 }}>
      <Text style={{ width: 40, fontSize: 15, color: c.sub }}>{title}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={hint} style={{ flex: 1, flexDirection: 'row', gap: 6 }}>
        {options.map(([v, label]) => {
          const on = v === value;
          return (
            <Pressable key={v} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={() => onChange(v)}
              style={{ flex: 1, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.fill : c.soft }}>
              <Text style={{ fontSize: 15, fontWeight: '600', color: on ? c.onFill : c.text }}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
