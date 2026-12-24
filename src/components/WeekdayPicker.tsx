import { Pressable, Text, View } from 'react-native';
import { DAYS } from '../format';
import { useColors } from '../theme';

export function WeekdayPicker({ days, onChange }: { days: number[]; onChange: (days: number[]) => void }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 4, padding: 16 }}>
      {[1, 2, 3, 4, 5, 6, 0].map((d) => {
        const on = days.includes(d);
        return (
          <Pressable key={d} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${DAYS[d]}요일`}
            onPress={() => onChange(on ? days.filter((x) => x !== d) : [...days, d].sort())}
            style={{ flex: 1, maxWidth: 44, aspectRatio: 1, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.fill : c.soft }}>
            <Text style={{ fontSize: 17, fontWeight: '600', color: on ? c.onFill : d === 0 ? c.red : c.text }}>{DAYS[d]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
