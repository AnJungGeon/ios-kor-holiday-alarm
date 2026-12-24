import { Text, View } from 'react-native';
import { dateText, DAYS } from '../format';
import { useColors } from '../theme';

export function RedDay({ date }: { date: string }) {
  const c = useColors();
  const d = new Date(`${date}T00:00:00Z`);
  return (
    <View accessible accessibilityLabel={dateText(date)} style={{ width: 56, paddingVertical: 10 }}>
      <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 26, lineHeight: 30, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -1, color: c.red }}>{d.getUTCDate()}</Text>
      <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 12, color: c.sub }}>{d.getUTCMonth() + 1}월 {DAYS[d.getUTCDay()]}</Text>
    </View>
  );
}
