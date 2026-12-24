import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Button } from '../components/Button';
import { Card, Row } from '../components/Card';
import { Choices } from '../components/Choices';
import { TimeField } from '../components/DateField';
import { Screen } from '../components/Screen';
import { Toggle } from '../components/Toggle';
import { WeekdayPicker } from '../components/WeekdayPicker';
import { newAlarm, SNOOZE_CHOICES, SNOOZE_DEFAULT } from '../core/alarm.ts';
import type { Alarm } from '../core/types.ts';
import { removeAlarm, saveAlarm } from '../state/actions';
import { getState } from '../state/store';
import { useColors } from '../theme';

const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

const LIMIT_CHOICES: [number, string][] = [[3, '3회'], [5, '5회'], [0, '계속']];
const SOUNDS = [['default', '기본음'], ['bell.wav', '종소리'], ['chime.wav', '차임'], ['beep.wav', '삐삐']];

export default function Edit() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const saved = getState().alarms.find((a) => a.id === id);
  const [a, setA] = useState<Alarm>(() => saved ?? newAlarm());
  const [asking, setAsking] = useState(false);
  const set = (patch: Partial<Alarm>) => setA((old) => ({ ...old, ...patch }));

  const save = () => {
    saveAlarm({ ...a, enabled: true });
    close();
  };
  const remove = () => {
    removeAlarm(a.id);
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
        <WeekdayPicker days={a.weekdays} onChange={(weekdays) => set({ weekdays })} />
      </Card>
      <Card note="대체공휴일과 임시공휴일에도 울리지 않습니다. 내 휴일에는 이 설정과 상관없이 울리지 않습니다.">
        <Row first label="공휴일에는 끄기" right={<Toggle label="공휴일에는 끄기" value={a.skipHolidays} onChange={(skipHolidays) => set({ skipHolidays })} />} />
        <Row label="이름" right={
          <TextInput accessibilityLabel="알람 이름" value={a.label} onChangeText={(label) => set({ label })} placeholder="알람" placeholderTextColor={c.sub} maxLength={30}
            style={{ flex: 2, minWidth: 0, fontSize: 17, color: c.text, textAlign: 'right', minHeight: 44 }} />
        } />
      </Card>
      <Card>
        <Row first label="다시 알림" right={<Toggle label="다시 알림" value={a.snoozeMinutes > 0} onChange={(on) => set({ snoozeMinutes: on ? SNOOZE_DEFAULT : 0 })} />} />
        {a.snoozeMinutes > 0 && (
          <>
            <Choices title="간격" label="다시 알림 간격" options={SNOOZE_CHOICES.map((m) => [m, `${m}분`])} value={a.snoozeMinutes} onChange={(snoozeMinutes) => set({ snoozeMinutes })} />
            <Choices title="횟수" label="다시 알림 횟수" options={LIMIT_CHOICES} value={a.snoozeLimit ?? 0} onChange={(snoozeLimit) => set({ snoozeLimit })} />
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
