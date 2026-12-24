import { useState } from 'react';
import { Text, View } from 'react-native';
import { Calendar } from '../../components/Calendar';
import { Card, Row } from '../../components/Card';
import { Screen } from '../../components/Screen';
import { StatusCard } from '../../components/StatusCard';
import { addDays, kstDate, monthCells } from '../../core/date.ts';
import { dayMarks, HORIZON_DAYS, occurrences } from '../../core/schedule.ts';
import { dateText, timeText } from '../../format';
import { bookedUntil, useStore } from '../../state/store';
import { useColors } from '../../theme';
import { useNow } from '../../useNow';

export default function Plan() {
  const c = useColors();
  const { alarms, holidays, personal, status } = useStore();
  const now = useNow();
  const today = kstDate(now);
  const last = addDays(today, HORIZON_DAYS - 1);
  const [picked, setPicked] = useState(today);
  const [shown, setMonth] = useState(today.slice(0, 7));
  const month = shown < today.slice(0, 7) ? today.slice(0, 7) : shown;

  const days = monthCells(month).filter((d) => d !== null);
  const list = occurrences(alarms, holidays, personal, now, days.length, days[0]);
  const booked = bookedUntil(status);
  const offName = (d: string) => [...personal, ...holidays].filter((h) => h.date === d).map((h) => h.name || '내 휴일').join(', ');
  const ofDay = occurrences(alarms, holidays, personal, now, 1, picked);
  const noHolidays = !holidays.some((h) => h.date >= `${month.slice(0, 4)}-01-01`);

  return (
    <Screen title="달력">
      <StatusCard />
      <Card note={noHolidays ? `${month.slice(0, 4)}년 공휴일은 아직 나오지 않아 표시되지 않습니다.` : undefined}>
        <Calendar month={month} first={today} picked={picked} marks={dayMarks(list, booked, last)} offName={offName} onMonth={setMonth} onPick={setPicked} />
      </Card>
      <Card title={dateText(picked)}
        note={`앞으로 ${HORIZON_DAYS}일치 알람을 미리 맞춰 두고, 앱을 열 때마다 뒤로 이어집니다.${booked ? ` 지금 ${status.count ?? 0}번 울리도록 맞춰져 있습니다.` : ''}`}>
        {offName(picked) ? <Row first label={offName(picked)} sub={personal.some((p) => p.date === picked) ? '내 휴일' : '공휴일'} left={<View style={{ width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: c.red }} />} /> : null}
        {ofDay.map((o, i) => (
          <Row key={o.alarm.id} first={i === 0 && !offName(picked)} label={timeText(o.alarm)} sub={o.alarm.label}
            right={<Text style={{ flexShrink: 1, textAlign: 'right', fontSize: 15, fontWeight: '600', color: o.skip !== undefined ? c.red : o.at < booked ? c.tint : c.sub }}>
              {o.skip !== undefined ? (o.skip ? `휴일 · ${o.skip}` : '내 휴일') : o.at < booked ? '울림' : o.date > last ? '예정' : '아직 안 맞춰짐'}
            </Text>} />
        ))}
        {ofDay.length === 0 && (
          <Row first={!offName(picked)} label={picked < today ? '지난 날짜입니다' : picked === today ? '오늘은 더 울리지 않습니다' : '이날은 알람이 없습니다'} />
        )}
      </Card>
    </Screen>
  );
}
