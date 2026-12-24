import { Platform, Switch } from 'react-native';
import { useColors } from '../theme';

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const c = useColors();
  const web = Platform.OS === 'web' ? { activeThumbColor: '#FFFFFF' } : null;
  return <Switch style={{ alignSelf: 'center' }} accessibilityLabel={label} trackColor={{ true: c.fill, false: Platform.OS === 'web' ? c.line : undefined }} value={value} onValueChange={onChange} {...web} />;
}
