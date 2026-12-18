import type { ThirteenCluesInformantView, ThirteenCluesPlayerView } from 'shared';
import { cn } from '../../../utils/cn';
import { ThirteenCluesCardFace } from './ThirteenCluesCardFace';

type Props = {
  informants: ThirteenCluesInformantView[];
  players: ThirteenCluesPlayerView['players'];
  myId: string;
  /** Opens the zoom for a card you have consulted. */
  onZoom?: (card: NonNullable<ThirteenCluesInformantView['card']>) => void;
  className?: string;
};

export function ThirteenCluesInformants({ informants, players, myId, onZoom, className }: Props) {
  if (informants.length === 0) {
    return (
      <p className="tc-muted m-0 text-sm">
        เกม 6 คนไม่มีผู้ให้ข้อมูล — เบาะแสทั้งหมดอยู่กับผู้เล่น
      </p>
    );
  }
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? id;

  return (
    <ul className={cn('tc-informants', className)} aria-label="ผู้ให้ข้อมูล A ถึง H">
      {informants.map((inf) => {
        const mine = inf.consultedBy.includes(myId);
        const others = inf.consultedBy.filter((id) => id !== myId);
        const title = others.length
          ? `ผู้ที่เคยเปิดดู: ${others.map(nameOf).join(', ')}`
          : 'ยังไม่มีใครอื่นเปิดดู';
        return (
          <li
            key={inf.letter}
            className={cn('tc-informant', mine && 'tc-informant--mine')}
            data-tc-informant={inf.letter}
            title={title}
          >
            <ThirteenCluesCardFace
              card={inf.card}
              tag={inf.letter}
              onClick={inf.card && onZoom ? () => onZoom(inf.card!) : undefined}
              ariaLabel={inf.card ? `ผู้ให้ข้อมูล ${inf.letter} (คุณเปิดดูแล้ว)` : undefined}
              backLabel={`ผู้ให้ข้อมูล ${inf.letter}`}
            />
            <span className="tc-informant__meta">
              {mine ? 'คุณเปิดดูแล้ว' : others.length ? `${others.length} คนเปิดดู` : 'ยังไม่เปิด'}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
