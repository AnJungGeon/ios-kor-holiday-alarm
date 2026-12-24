import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { stableId, type Alarm } from '../core/schedule.ts';
import { TimeField } from '../DateField';
import { getState } from '../store';
import { update } from '../sync';
import { Button, Card, DAYS, Row, Screen, Toggle, useColors } from '../ui';

// 브라우저에서 이 주소로 바로 들어오면 돌아갈 화면이 없다.
const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

const SNOOZE_CHOICES = [5, 10, 15, 30]; // 갤럭시 시계 앱과 같다
const SNOOZE_DEFAULT = SNOOZE_CHOICES[0];
const LIMIT_CHOICES: [number, string][] = [[3, '3회'], [5, '5회'], [0, '계속']];
const SOUNDS = [['default', '기본음'], ['bell.wav', '종소리'], ['chime.wav', '차임'], ['beep.wav', '삐삐']];

function Choices({ title, options, value, onChange }: { title: string; options: [number, string][]; value: number; onChange: (v: number) => void }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingBottom: 12 }}>
      <Text style={{ width: 40, fontSize: 15, color: c.sub }}>{title}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={`다시 알림 ${title}`} style={{ flex: 1, flexDirection: 'row', gap: 6 }}>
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

export default function Edit() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const saved = getState().alarms.find((a) => a.id === id);
  const [a, setA] = useState<Alarm>(() =>
    saved ?? { id: stableId(`${Date.now()}${Math.random()}`), label: '', hour: 7, minute: 0, weekdays: [1, 2, 3, 4, 5], enabled: true, skipHolidays: true, snoozeMinutes: SNOOZE_DEFAULT, snoozeLimit: 3, sound: 'default' },
  );
  const [asking, setAsking] = useState(false);
  const set = (patch: Partial<Alarm>) => setA((old) => ({ ...old, ...patch }));

  const save = () => {
    const { alarms } = getState();
    const next = { ...a, enabled: true };
    update({ alarms: saved ? alarms.map((x) => (x.id === a.id ? next : x)) : [...alarms, next] });
    close();
  };
  const remove = () => {
    update({ alarms: getState().alarms.filter((x) => x.id !== a.id) });
    close();
  };

  return (
    <Screen>
      <Stack.Screen options={{
        title: saved ? '알람 수정' : '새 알람',
        headerLeft: () => <Button label="취소" color={c.text} onPress={close} />,
        headerRight: () => <Button label="저장" disabled={a.weekdays.length === 0} onPress={save} />,
      }} />
      <Card><View style={{ alignItems: 'center', padding: 8 }}><TimeField hour={a.hour} minute={a.minute} onChange={(hour, minute) => set({ hour, minute })} /></View></Card>
      <Card title="반복" note={a.weekdays.length === 0 ? '요일을 하나 이상 골라 주세요.' : undefined}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 4, padding: 16 }}>
          {[1, 2, 3, 4, 5, 6, 0].map((d) => {
            const on = a.weekdays.includes(d);
            return (
              <Pressable key={d} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${DAYS[d]}요일`}
                onPress={() => set({ weekdays: on ? a.weekdays.filter((x) => x !== d) : [...a.weekdays, d].sort() })}
                style={{ flex: 1, maxWidth: 44, aspectRatio: 1, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.fill : c.soft }}>
                <Text style={{ fontSize: 17, fontWeight: '600', color: on ? c.onFill : d === 0 ? c.red : c.text }}>{DAYS[d]}</Text>
              </Pressable>
            );
          })}
        </View>
      </Card>
      <Card note="대체공휴일과 임시공휴일에도 쉽니다. 내 휴일에는 이 설정과 상관없이 항상 쉽니다.">
        <Row first label="공휴일에 쉬기" right={<Toggle label="공휴일에 쉬기" value={a.skipHolidays} onChange={(skipHolidays) => set({ skipHolidays })} />} />
        <Row label="이름" right={
          <TextInput accessibilityLabel="알람 이름" value={a.label} onChangeText={(label) => set({ label })} placeholder="알람" placeholderTextColor={c.sub} maxLength={30}
            style={{ flex: 2, minWidth: 0, fontSize: 17, color: c.text, textAlign: 'right', minHeight: 44 }} />
        } />
      </Card>
      <Card>
        <Row first label="다시 알림" right={<Toggle label="다시 알림" value={a.snoozeMinutes > 0} onChange={(on) => set({ snoozeMinutes: on ? SNOOZE_DEFAULT : 0 })} />} />
        {a.snoozeMinutes > 0 && (
          <>
            <Choices title="간격" options={SNOOZE_CHOICES.map((m) => [m, `${m}분`])} value={a.snoozeMinutes} onChange={(snoozeMinutes) => set({ snoozeMinutes })} />
            <Choices title="횟수" options={LIMIT_CHOICES} value={a.snoozeLimit ?? 0} onChange={(snoozeLimit) => set({ snoozeLimit })} />
          </>
        )}
      </Card>
      <Card title="알람음">
        {SOUNDS.map(([file, label], i) => (
          <Row key={file} first={i === 0} label={label} onPress={() => set({ sound: file })}
            right={a.sound === file ? <Text accessibilityLabel="선택됨" style={{ fontSize: 17, fontWeight: '700', color: c.tint }}>✓</Text> : null} />
        ))}
      </Card>
      {saved && (
        <Card>
          {asking ? (
            <Row first label="이 알람을 삭제할까요?" right={<><Button label="취소" color={c.sub} onPress={() => setAsking(false)} /><Button label="삭제" color={c.red} onPress={remove} /></>} />
          ) : (
            <View style={{ alignItems: 'center', paddingVertical: 4 }}><Button label="알람 삭제" color={c.red} onPress={() => setAsking(true)} /></View>
          )}
        </Card>
      )}
    </Screen>
  );
}
