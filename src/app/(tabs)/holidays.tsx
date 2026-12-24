import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { addDays, DAY, dateRange, groupDays, kstDate } from '../../core/schedule.ts';
import { DateField } from '../../DateField';
import { useStore } from '../../store';
import { refresh, update } from '../../sync';
import { Button, Card, dateText, DAYS, MainButton, Row, Screen, useColors, useNow } from '../../ui';

const MAX_DAYS = 366;
const gap = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

export default function Holidays() {
  const c = useColors();
  const { holidays, personal, holidaysAt, holidayError } = useStore();
  const today = kstDate(useNow());
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const length = gap(start, end) + 1;

  const add = () => {
    const days = dateRange(start, end).map((date) => ({ date, name: name.trim() || '휴가' }));
    const picked = new Set(days.map((d) => d.date));
    update({ personal: [...personal.filter((p) => !picked.has(p.date)), ...days].sort((a, b) => a.date.localeCompare(b.date)) });
    setName('');
  };

  const load = async () => {
    setBusy(true);
    await refresh();
    setBusy(false);
  };

  const mine = groupDays(personal.filter((p) => p.date >= today));
  const coming = holidays.filter((h) => h.date >= today && h.date < addDays(today, 365));
  return (
    <Screen title="휴일">
      <View style={{ backgroundColor: c.card, borderRadius: 24, padding: 20, marginBottom: 24 }}>
        <Text style={{ fontSize: 14, color: c.sub }}>마지막으로 받은 날</Text>
        <Text style={{ fontSize: 22, fontWeight: '700', color: c.text, marginTop: 2, marginBottom: 14 }}>
          {holidaysAt ? dateText(kstDate(holidaysAt)) : '아직 받지 않았습니다'}
        </Text>
        <MainButton label={busy ? '받는 중' : '공휴일 새로 받기'} disabled={busy} onPress={load} />
        {holidayError && !busy ? (
          <View accessibilityLiveRegion="polite" style={{ backgroundColor: c.soft, borderRadius: 14, padding: 14, marginTop: 12 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: c.text }}>새로 받지 못했습니다</Text>
            <Text style={{ fontSize: 14, lineHeight: 20, color: c.text, marginTop: 2 }}>{holidayError} 기존 공휴일은 그대로 쓰고 있습니다.</Text>
          </View>
        ) : (
          <Text style={{ fontSize: 13, lineHeight: 19, color: c.sub, marginTop: 12 }}>
            구글 캘린더의 한국 휴일을 받습니다. 새 임시공휴일은 이 버튼을 눌러야 반영됩니다.{holidaysAt ? '' : ' 지금은 앱에 들어 있던 공휴일을 쓰고 있습니다.'}
          </Text>
        )}
      </View>

      <Card title="내 휴일" note="휴가나 갑자기 생긴 임시공휴일을 넣으면 그날은 모든 알람이 쉽니다.">
        {mine.map((g, i) => (
          <Row key={g.start} first={i === 0} left={<RedDay date={g.start} />}
            label={g.name} sub={g.start === g.end ? dateText(g.start) : `${dateText(g.start)} ~ ${dateText(g.end)}, ${gap(g.start, g.end) + 1}일`}
            right={<Button label="삭제" color={c.sub} onPress={() => update({ personal: personal.filter((x) => x.date < g.start || x.date > g.end) })} />} />
        ))}
        <Row first={mine.length === 0} label="시작" right={<DateField label="시작 날짜" value={start} min={today} onChange={(d) => { setStart(d); if (d > end) setEnd(d); }} />} />
        <Row label="끝" right={<DateField label="끝 날짜" value={end} min={start} onChange={(d) => setEnd(d < start ? start : d)} />} />
        <Row label="이름" right={
          <TextInput accessibilityLabel="휴일 이름" value={name} onChangeText={setName} placeholder="휴가" placeholderTextColor={c.sub} maxLength={20}
            style={{ flex: 2, minWidth: 0, fontSize: 17, color: c.text, textAlign: 'right', minHeight: 44 }} />
        } />
        <View style={{ padding: 16, paddingTop: 8 }}>
          <MainButton label={length > MAX_DAYS ? `한 번에 ${MAX_DAYS}일까지 넣을 수 있습니다` : length > 1 ? `${length}일 추가` : '추가'} disabled={length > MAX_DAYS} onPress={add} />
        </View>
      </Card>

      <Card title="다가오는 공휴일">
        {coming.length === 0 && <Row first label="앞으로 1년 안의 공휴일이 없습니다" sub="공휴일을 새로 받아 주세요." />}
        {coming.map((h, i) => (
          <Row key={h.date + h.name} first={i === 0} left={<RedDay date={h.date} />} label={h.name}
            right={<Text style={{ fontSize: 14, color: c.sub }}>{h.date === today ? '오늘' : `${gap(today, h.date)}일 뒤`}</Text>} />
        ))}
      </Card>
    </Screen>
  );
}

/** 달력에서 떼어 낸 듯한 빨간 날짜 */
function RedDay({ date }: { date: string }) {
  const c = useColors();
  const d = new Date(`${date}T00:00:00Z`);
  return (
    <View accessible accessibilityLabel={dateText(date)} style={{ width: 56, paddingVertical: 10 }}>
      <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 26, lineHeight: 30, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -1, color: c.red }}>{d.getUTCDate()}</Text>
      <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 12, color: c.sub }}>{d.getUTCMonth() + 1}월 {DAYS[d.getUTCDay()]}</Text>
    </View>
  );
}
