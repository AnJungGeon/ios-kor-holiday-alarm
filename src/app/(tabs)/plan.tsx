import { useState } from 'react';
import { Text, View } from 'react-native';
import { Calendar } from '../../components/Calendar';
import { Card, Row } from '../../components/Card';
import { Screen } from '../../components/Screen';
import { StatusCard } from '../../components/StatusCard';
import { addDays, kstDate } from '../../core/date.ts';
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

  const list = occurrences(alarms, holidays, personal, now);
  const booked = bookedUntil(status);
  const offName = (d: string) => [...personal, ...holidays].filter((h) => h.date === d).map((h) => h.name || '내 휴일').join(', ');
  const ofDay = list.filter((o) => o.date === picked);
  const inRange = picked >= today && picked <= last;

  return (
    <Screen title="달력">
      <StatusCard />
      <Card>
        <Calendar month={month} first={today} last={last} picked={picked} marks={dayMarks(list, booked)} offName={offName} onMonth={setMonth} onPick={setPicked} />
      </Card>
      <Card title={dateText(picked)}
        note={`앞으로 ${HORIZON_DAYS}일치 알람을 미리 맞춰 두고, 앱을 열 때마다 뒤로 이어집니다.${booked ? ` 지금 ${status.count ?? 0}번 울리도록 맞춰져 있습니다.` : ''}`}>
        {offName(picked) ? <Row first label={offName(picked)} sub={personal.some((p) => p.date === picked) ? '내 휴일' : '공휴일'} left={<View style={{ width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: c.red }} />} /> : null}
        {ofDay.map((o, i) => (
          <Row key={o.alarm.id} first={i === 0 && !offName(picked)} label={timeText(o.alarm)} sub={o.alarm.label}
            right={<Text style={{ flexShrink: 1, textAlign: 'right', fontSize: 15, fontWeight: '600', color: o.skip !== undefined ? c.red : o.at < booked ? c.tint : c.sub }}>
              {o.skip !== undefined ? `쉼 · ${o.skip || '내 휴일'}` : o.at < booked ? '울림' : '아직 안 맞춰짐'}
            </Text>} />
        ))}
        {ofDay.length === 0 && (
          <Row first={!offName(picked)} label={picked < today ? '지난 날짜입니다' : inRange ? (picked === today ? '오늘은 더 울리지 않습니다' : '이날은 알람이 없습니다') : '아직 알람을 맞추지 않은 날입니다'}
            sub={picked > last ? `${dateText(addDays(picked, 1 - HORIZON_DAYS))}에 앱을 열면 맞춰집니다.` : undefined} />
        )}
      </Card>
    </Screen>
  );
}
