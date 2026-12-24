import { justRang } from '../core/snooze.ts';
import type { Reservation } from '../core/types.ts';
import { momentText } from '../format';
import { dismissSnooze } from '../state/actions';
import { useStore } from '../state/store';
import { cancelSnooze, snooze } from '../state/sync';
import { useColors } from '../theme';
import { useNow } from '../useNow';
import { Button } from './Button';
import { Card, Row } from './Card';

const ASK_FOR = 15 * 60_000;
const left = (r: Reservation) => (r.snoozeLeft < 0 ? '' : r.snoozeLeft ? `${r.snoozeLeft}번 더 미룰 수 있습니다.` : '마지막 알림입니다.');

export function SnoozeCard() {
  const c = useColors();
  const now = useNow();
  const { alarms, holidays, personal, snoozes, seenAt, status } = useStore();
  if (status.permission !== 'authorized') return null;
  const rang = justRang(alarms, holidays, personal, snoozes, now).find((r) => r.at > seenAt && r.at > now - ASK_FOR && r.snoozeLeft !== 0);
  return (
    <>
      {snoozes.filter((s) => s.at > now).map((s) => (
        <Card key={s.id} note={left(s) || undefined}>
          <Row first label={`${momentText(s.at)}에 다시 울립니다`} right={<Button label="취소" color={c.red} onPress={() => cancelSnooze(s.id)} />} />
        </Card>
      ))}
      {rang && (
        <Card>
          <Row first label="다시 울릴까요?" right={<>
            <Button label="아니요" color={c.sub} onPress={dismissSnooze} />
            <Button label={`${rang.snoozeMinutes}분 뒤`} onPress={() => snooze(rang)} />
          </>} />
        </Card>
      )}
    </>
  );
}
