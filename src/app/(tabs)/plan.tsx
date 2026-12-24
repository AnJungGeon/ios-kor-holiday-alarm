import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { addDays, dayMarks, HORIZON_DAYS, kstDate, monthCells, occurrences, weekday } from '../../core/schedule.ts';
import { bookedUntil, StatusCard } from '../../StatusCard';
import { useStore } from '../../store';
import { Card, dateText, Day, dayLabel, Legend, Row, Screen, timeText, useColors, useNow, WeekHead } from '../../ui';

export default function Plan() {
  const c = useColors();
  const { alarms, holidays, personal, status } = useStore();
  const now = useNow();
  const today = kstDate(now);
  const last = addDays(today, HORIZON_DAYS - 1);
  const [picked, setPicked] = useState(today);
  const [shown, setMonth] = useState(today.slice(0, 7));
  const month = shown < today.slice(0, 7) ? today.slice(0, 7) : shown; // 켜 둔 채 달이 바뀐 경우

  const list = occurrences(alarms, holidays, personal, now);
  const booked = bookedUntil(status);
  const marks = dayMarks(list, booked);
  const offName = (d: string) => [...personal, ...holidays].filter((h) => h.date === d).map((h) => h.name || '내 휴일').join(', ');
  const cells = monthCells(month);
  const ofDay = list.filter((o) => o.date === picked);
  const inRange = picked >= today && picked <= last;

  const arrow = (label: string, sign: string, to: string) => {
    const disabled = to < today.slice(0, 7) || to > last.slice(0, 7);
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={() => setMonth(to)}
        style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.soft, opacity: disabled ? 0.35 : pressed ? 0.5 : 1 })}>
        <Text style={{ fontSize: 24, lineHeight: 28, color: c.text }}>{sign}</Text>
      </Pressable>
    );
  };

  return (
    <Screen title="달력">
      <StatusCard />
      <Card>
        <View style={{ padding: 12, paddingBottom: 18 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            {arrow('이전 달', '‹', addDays(`${month}-01`, -1).slice(0, 7))}
            <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: '700', color: c.text }}>{month.slice(0, 4)}년 {Number(month.slice(5))}월</Text>
            {arrow('다음 달', '›', addDays(`${month}-01`, 31).slice(0, 7))}
          </View>
          <WeekHead />
          {Array.from({ length: cells.length / 7 }, (_, w) => (
            <View key={w} style={{ flexDirection: 'row' }}>
              {cells.slice(w * 7, w * 7 + 7).map((d, i) => d === null ? <View key={i} style={{ flex: 1 }} /> : (
                <Pressable key={d} accessibilityRole="button" accessibilityState={{ selected: d === picked }} accessibilityLabel={dayLabel(d, marks.get(d), offName(d))}
                  onPress={() => setPicked(d)} style={{ flex: 1, paddingTop: 6, paddingBottom: 3, marginTop: 4, borderRadius: 14, backgroundColor: d === picked ? c.soft : 'transparent' }}>
                  <Day date={d} kind={marks.get(d)?.state ?? 'none'} partial={marks.get(d)?.partial} red={weekday(d) === 0 || !!offName(d)} today={d === today} faded={d < today || d > last} />
                </Pressable>
              ))}
            </View>
          ))}
          <View style={{ paddingHorizontal: 8 }}><Legend kinds={['ring', 'off', 'pending']} partial={cells.some((d) => d && marks.get(d)?.partial)} /></View>
        </View>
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
