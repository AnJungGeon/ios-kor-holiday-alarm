import DateTimePicker from '@react-native-community/datetimepicker';
import { kstDate, kstTime } from './core/schedule.ts';

/** 한국 시간대로 고정한 날짜 고르기 */
export function DateField({ label, value, min, onChange }: { label: string; value: string; min?: string; onChange: (d: string) => void }) {
  return (
    <DateTimePicker
      accessibilityLabel={label}
      mode="date"
      display="compact"
      locale="ko-KR"
      timeZoneName="Asia/Seoul"
      value={new Date(kstTime(value, 12, 0))}
      minimumDate={min ? new Date(kstTime(min, 0, 0)) : undefined}
      onValueChange={(_e, d) => onChange(kstDate(d.getTime()))}
    />
  );
}

export function TimeField({ hour, minute, onChange }: { hour: number; minute: number; onChange: (hour: number, minute: number) => void }) {
  return (
    <DateTimePicker
      mode="time"
      display="spinner"
      locale="ko-KR"
      timeZoneName="Asia/Seoul"
      value={new Date(kstTime('2026-01-01', hour, minute))}
      onValueChange={(_e, d) => {
        const m = (Math.floor(d.getTime() / 60_000) + 540) % 1440;
        onChange(Math.floor(m / 60), m % 60);
      }}
    />
  );
}
