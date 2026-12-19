import {
  getThirteenCluesCard,
  thirteenCluesQuestionLabelTh,
  type ThirteenCluesLogEntry,
  type ThirteenCluesPlayerView,
} from 'shared';
import { Badge } from '../../../components/ui';
import { cn } from '../../../utils/cn';
import { thirteenCluesCardNameById } from '../art';

type Props = {
  log: ThirteenCluesLogEntry[];
  players: ThirteenCluesPlayerView['players'];
  myId: string;
  /** Render the list only — parent owns the sticky panel chrome. */
  embedded?: boolean;
  className?: string;
};

function cardNames(ids: string[]) {
  return ids
    .map((id) => {
      try {
        getThirteenCluesCard(id);
        return thirteenCluesCardNameById(id);
      } catch {
        return id;
      }
    })
    .join(' · ');
}

export function ThirteenCluesLog({ log, players, myId, embedded = false, className }: Props) {
  const nameOf = (id: string) => {
    const name = players.find((p) => p.id === id)?.name ?? id;
    return id === myId ? `${name} (คุณ)` : name;
  };

  const rows = [...log].reverse();
  const list =
    rows.length === 0 ? (
      <p className="tc-muted m-0 text-sm">ยังไม่มีการสอบสวน</p>
    ) : (
      <ol className="tc-log__list" aria-live="polite">
        {rows.map((entry) => (
          <li key={entry.id} className={cn('tc-log__item', `tc-log__item--${entry.kind}`)}>
            <LogLine entry={entry} nameOf={nameOf} myId={myId} />
          </li>
        ))}
      </ol>
    );

  if (embedded) {
    return (
      <div className={cn('tc-log tc-log--embedded', className)}>
        <p className="tc-muted m-0 mb-2 text-xs">ล่าสุดอยู่บนสุด</p>
        {list}
      </div>
    );
  }

  return (
    <section className={cn('tc-panel tc-log', className)} aria-label="บันทึกการสืบสวน">
      <header className="tc-panel__head">
        <h2 className="tc-panel__title">บันทึกการสืบสวน</h2>
        <span className="tc-muted text-xs">ล่าสุดอยู่บนสุด</span>
      </header>
      {list}
    </section>
  );
}

function LogLine({
  entry,
  nameOf,
  myId,
}: {
  entry: ThirteenCluesLogEntry;
  nameOf: (id: string) => string;
  myId: string;
}) {
  switch (entry.kind) {
    case 'question': {
      const asker = nameOf(entry.askerId);
      const target = nameOf(entry.targetId);
      if (entry.redacted || !entry.question || entry.answer == null) {
        return (
          <>
            <Badge size="sm" variant="warning">
              ลับ
            </Badge>{' '}
            <strong>{asker}</strong> ถาม <strong>{target}</strong> แบบลับ —
            คนอื่นไม่เห็นคำถามและคำตอบ
          </>
        );
      }
      const involved = entry.askerId === myId || entry.targetId === myId;
      return (
        <>
          {entry.topSecret ? (
            <>
              <Badge size="sm" variant="warning">
                ลับ
              </Badge>{' '}
            </>
          ) : null}
          <strong>{asker}</strong> ถาม <strong>{target}</strong>
          {entry.hiddenSlot
            ? ` (นับการ์ดลับหลังฉากใบ${entry.hiddenSlot === 'left' ? 'ซ้าย' : 'ขวา'}ของอีกฝ่าย)`
            : ''}
          : <span className="tc-log__q">{thirteenCluesQuestionLabelTh(entry.question)}</span> →{' '}
          <span className="tc-log__a">{entry.answer} ใบ</span>
          {entry.topSecret && involved ? (
            <span className="tc-muted"> · เฉพาะคุณสองคนที่เห็น</span>
          ) : null}
        </>
      );
    }
    case 'informant':
      return (
        <>
          <strong>{nameOf(entry.playerId)}</strong> แอบดูผู้ให้ข้อมูล{' '}
          <span className="tc-log__a">{entry.letter}</span>
        </>
      );
    case 'accusation_wrong':
      return (
        <>
          <strong>{nameOf(entry.playerId)}</strong> กล่าวหาผิด
        </>
      );
    case 'accusation_correct':
      return (
        <>
          <strong>{nameOf(entry.playerId)}</strong> กล่าวหาถูกต้อง!{' '}
          <span className="tc-muted">
            {cardNames([entry.personId, entry.locationId, entry.weaponId])}
          </span>
        </>
      );
    case 'steal_glass':
      return (
        <>
          <strong>{nameOf(entry.playerId)}</strong> ขโมยแว่นขยายจาก{' '}
          <strong>{nameOf(entry.fromPlayerId)}</strong>
        </>
      );
    case 'take_glass_supply':
      return (
        <>
          <strong>{nameOf(entry.playerId)}</strong> หยิบแว่นขยายจากกอง
        </>
      );
    default:
      return null;
  }
}
