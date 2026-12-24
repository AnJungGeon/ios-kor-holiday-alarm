// 브라우저 미리보기용. 아이폰에서는 DateField.tsx 의 iOS 기본 휠이 나온다.
import { useColorScheme } from 'react-native';
import { useColors } from './ui';

const useField = () => {
  const c = useColors();
  return { colorScheme: useColorScheme() === 'dark' ? 'dark' : 'light', color: c.text, background: c.soft, border: 0, borderRadius: 12, fontFamily: 'inherit' } as const;
};

export function DateField({ label, value, min, onChange }: { label: string; value: string; min?: string; onChange: (d: string) => void }) {
  const field = useField();
  return <input aria-label={label} type="date" value={value} min={min} onChange={(e) => e.target.value && onChange(e.target.value)} style={{ ...field, fontSize: 16, padding: '8px 12px' }} />;
}

export function TimeField({ hour, minute, onChange }: { hour: number; minute: number; onChange: (h: number, m: number) => void }) {
  const field = useField();
  const two = (n: number) => String(n).padStart(2, '0');
  return (
    <input aria-label="시각" type="time" value={`${two(hour)}:${two(minute)}`} style={{ ...field, background: 'transparent', fontSize: 44, fontWeight: 700, padding: 16 }} onChange={(e) => {
      const [h, m] = e.target.value.split(':').map(Number);
      if (e.target.value) onChange(h, m);
    }} />
  );
}
