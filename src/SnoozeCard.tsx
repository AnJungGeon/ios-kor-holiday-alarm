import { justRang, kstDate, type Reservation } from './core/schedule.ts';
import { setState, useStore } from './store';
import { cancelSnooze, snooze } from './sync';
import { Button, Card, Row, timeText, useColors, useNow } from './ui';

const ASK_FOR = 15 * 60_000;
const clock = (ms: number) => {
  const d = new Date(ms - Date.parse(`${kstDate(ms)}T00:00:00+09:00`));
  return timeText({ hour: d.getUTCHours(), minute: d.getUTCMinutes() });
};
const left = (r: Reservation) => (r.snoozeLeft < 0 ? '' : r.snoozeLeft ? `${r.snoozeLeft}번 더 미룰 수 있습니다.` : '마지막 알림입니다.');

/** 다시 알림을 기다리는 중이거나 알람이 방금 울렸을 때만 보인다. */
export function SnoozeCard() {
  const c = useColors();
  const now = useNow();
  const { alarms, holidays, personal, snoozes, seenAt, status } = useStore();
  if (status.permission !== 'authorized') return null;
  // 버튼을 눌러 앱이 열리면서 알람이 이미 꺼졌을 수 있다. 그때는 다시 울릴지 묻는다.
  const rang = justRang(alarms, holidays, personal, snoozes, now).find((r) => r.at > seenAt && r.at > now - ASK_FOR && r.snoozeLeft !== 0);
  return (
    <>
      {snoozes.filter((s) => s.at > now).map((s) => (
        <Card key={s.id} note={left(s) || undefined}>
          <Row first label={`${clock(s.at)}에 다시 울립니다`} right={<Button label="취소" color={c.red} onPress={() => cancelSnooze(s.id)} />} />
        </Card>
      ))}
      {rang && (
        <Card>
          <Row first label="다시 울릴까요?" right={<>
            <Button label="아니요" color={c.sub} onPress={() => setState({ seenAt: Date.now() })} />
            <Button label={`${rang.snoozeMinutes}분 뒤`} onPress={() => snooze(rang)} />
          </>} />
        </Card>
      )}
    </>
  );
}
