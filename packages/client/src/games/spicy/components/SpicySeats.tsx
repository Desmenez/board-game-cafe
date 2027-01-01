import { useState, useSyncExternalStore } from 'react';
import { Hand, Layers, Trophy } from 'lucide-react';
import type { SpicyPlayerView, SpicyPublicSeat } from 'shared';
import {
  SeatList,
  Sheet,
  flyAnchor,
  seatAnchor,
  usePlayerDecoration,
} from '../../../components/game-kit';
import {
  NameplateFrameVideo,
  PlayerAvatar,
  PlayerAvatarIconBadge,
  PlayerNameplate,
} from '../../../components/player-avatar';
import { cn } from '../../../utils/cn';
import { SpicyRosterStatChip } from './SpicyRosterStatChip';

type Props = {
  view: SpicyPlayerView;
  myId: string;
};

type SeatState = {
  seat: SpicyPublicSeat;
  order: number;
  isMe: boolean;
  active: boolean;
  /** Owns the top card of the spicy pile, the one that can be challenged. */
  topOwner: boolean;
  /** Said no to challenging the last card for a trophy. */
  declined: boolean;
};

const AVATAR = 36;
const DESKTOP_QUERY = '(min-width: 64rem)';

function subscribeDesktop(callback: () => void) {
  if (typeof matchMedia !== 'function') return () => {};
  const query = matchMedia(DESKTOP_QUERY);
  query.addEventListener('change', callback);
  return () => query.removeEventListener('change', callback);
}

function readDesktop() {
  return typeof matchMedia === 'function' && matchMedia(DESKTOP_QUERY).matches;
}

function buildSeats(view: SpicyPlayerView, myId: string): SeatState[] {
  const live = view.phase !== 'game_over';
  return view.seats.map((seat, index) => ({
    seat,
    order: index + 1,
    isMe: seat.id === myId,
    active: live && seat.id === view.activePlayerId,
    topOwner: seat.id === view.topOwnerId && view.spicyStackCount > 0,
    declined: view.phase === 'trophy_window' && view.declineChallengeIds.includes(seat.id),
  }));
}

function SeatPanel({ state, motionTarget }: { state: SeatState; motionTarget: boolean }) {
  const { seat } = state;
  const deco = usePlayerDecoration(seat.id);

  return (
    <article
      className="spicy-seat"
      data-active={state.active}
      aria-current={state.active ? 'true' : undefined}
      {...flyAnchor(seatAnchor(seat.id))}
    >
      <header
        className={cn(
          'spicy-seat__head',
          deco.framed && 'spicy-seat__head--framed',
          deco.framed && deco.frame.className,
        )}
        style={deco.framed ? deco.frame.style : undefined}
      >
        {deco.framed ? <NameplateFrameVideo nameplateId={deco.nameplateId} /> : null}
        {/* `data-seat`: where the motion hook flies cards to and from. */}
        <span className="spicy-seat__avatar" data-seat={motionTarget ? seat.id : undefined}>
          <PlayerAvatar playerId={seat.id} name={seat.name} size={AVATAR} decorative />
          <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={AVATAR} />
        </span>
        <div className="spicy-seat__who">
          <h3 className="spicy-seat__name">
            <PlayerNameplate
              name={seat.name}
              nameplateId={deco.nameplateId}
              titleId={deco.titleId}
              chipId={deco.chipId}
              surface="text"
              className="min-w-0"
            />
            {state.isMe ? <span className="spicy-seat__you">(คุณ)</span> : null}
          </h3>
          <p className="spicy-seat__status">
            {state.active ? 'กำลังเล่น' : `ลำดับ ${state.order}`}
          </p>
        </div>
      </header>

      <div className="spicy-seat__row">
        <span className="spicy-seat__stats">
          <SpicyRosterStatChip
            icon={<Hand size={12} strokeWidth={2.25} aria-hidden />}
            value={seat.handCount}
            label="มือ"
            title="การ์ดในมือ"
          />
          <SpicyRosterStatChip
            icon={<Layers size={12} strokeWidth={2.25} aria-hidden />}
            value={seat.wonCount}
            label="กองชนะ"
            title="กองชนะ — นับเป็นคะแนนท้ายเกม"
            emphasize={seat.wonCount > 0}
          />
          <SpicyRosterStatChip
            icon={<Trophy size={12} strokeWidth={2.25} aria-hidden />}
            value={seat.trophies}
            label="ถ้วย"
            title="ถ้วยรางวัล (+10 แต้มต่อถ้วย)"
            emphasize={seat.trophies > 0}
          />
        </span>
        {state.topOwner ? (
          <span className="spicy-seat__tag" data-tone="top" title="เจ้าของใบบนสุดของกอง">
            บนสุด
          </span>
        ) : null}
        {state.declined ? (
          <span className="spicy-seat__tag" title="ไม่ท้าถ้วย">
            ไม่ท้า
          </span>
        ) : null}
      </div>
    </article>
  );
}

/**
 * Everyone at the table: cards in hand, cards won and trophies. Desktop: a rail of
 * panels. Below that: a strip; tapping it opens the panels in a sheet.
 */
export function SpicySeats({ view, myId }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const desktop = useSyncExternalStore(subscribeDesktop, readDesktop, () => false);
  const seats = buildSeats(view, myId);

  const panels = (motionTarget: boolean) => (
    <ul className="spicy-seats__list">
      {seats.map((state) => (
        <li key={state.seat.id}>
          <SeatPanel state={state} motionTarget={motionTarget} />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="spicy-seats">
      <div className="spicy-seats__strip">
        <SeatList
          layout="strip"
          myId={myId}
          ariaLabel="ผู้เล่น — แตะเพื่อดูรายละเอียด"
          seats={seats.map((state) => ({
            id: state.seat.id,
            name: state.seat.name,
            active: state.active,
            trailing: (
              <span
                className="spicy-seat-chip"
                data-top={state.topOwner || undefined}
                data-seat={desktop ? undefined : state.seat.id}
                aria-label={`มือ ${state.seat.handCount} · กองชนะ ${state.seat.wonCount} · ถ้วย ${state.seat.trophies}`}
              >
                <Hand size={13} aria-hidden />
                <span aria-hidden>{state.seat.handCount}</span>
                {state.seat.trophies > 0 ? (
                  <>
                    <Trophy size={13} aria-hidden />
                    <span aria-hidden>{state.seat.trophies}</span>
                  </>
                ) : null}
              </span>
            ),
            onClick: () => setSheetOpen(true),
          }))}
        />
      </div>
      <div className="spicy-seats__rail">{panels(desktop)}</div>
      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="ผู้เล่น">
        {panels(false)}
      </Sheet>
    </div>
  );
}
