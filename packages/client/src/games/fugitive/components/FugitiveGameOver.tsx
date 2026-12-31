import { useCallback } from 'react';
import { Footprints, Shield } from 'lucide-react';
import type { FugitivePlayerView } from 'shared';
import { usePlayerDecoration } from '../../../components/game-kit';
import { GameOverModal } from '../../../components/game-shell';
import {
  PlayerAvatar,
  PlayerAvatarIconBadge,
  PlayerNameplate,
} from '../../../components/player-avatar';
import { startWinCelebrationLoop } from '../../../utils/winCelebration';
import { FUGITIVE_ROLE_LABEL } from '../lib/fugitiveSeats';
import { FugitiveCardFace } from './FugitiveCardFace';

type Props = {
  gameState: FugitivePlayerView;
  myId: string;
  onLeave: () => void;
  onRestart?: () => void;
};

const TITLE_ID = 'fugitive-game-over-title';
const AVATAR = 28;

function PlayerRow({
  playerId,
  name,
  role,
  won,
}: {
  playerId: string;
  name: string;
  role: keyof typeof FUGITIVE_ROLE_LABEL;
  won: boolean;
}) {
  const deco = usePlayerDecoration(playerId);
  return (
    <li className="fug-end__player" data-won={won}>
      <span className="fug-end__avatar">
        <PlayerAvatar playerId={playerId} name={name} size={AVATAR} decorative />
        <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={AVATAR} />
      </span>
      <span className="fug-end__who">
        <PlayerNameplate
          name={name}
          nameplateId={deco.nameplateId}
          titleId={deco.titleId}
          chipId={deco.chipId}
          surface="text"
          className="min-w-0"
        />
        <span className="fug-end__role">{FUGITIVE_ROLE_LABEL[role]}</span>
      </span>
      <span className="fug-end__result">{won ? 'ชนะ' : 'แพ้'}</span>
    </li>
  );
}

function slotNote(value: number | undefined, revealed: boolean) {
  if (value === 0) return 'เริ่ม';
  if (value === 42) return 'หนี';
  return revealed ? 'เจอแล้ว' : 'รอด';
}

export function FugitiveGameOver({ gameState: gs, myId, onLeave, onRestart }: Props) {
  const startCelebration = useCallback(() => startWinCelebrationLoop(), []);
  const result = gs.gameResult;
  if (!result) return null;

  const iWon = result.winners.includes(myId);
  const fugitiveWon = result.winners.includes(gs.fugitiveId);
  const players = [...gs.players].sort(
    (a, b) => Number(result.winners.includes(b.id)) - Number(result.winners.includes(a.id)),
  );

  return (
    <GameOverModal
      titleId={TITLE_ID}
      gameId="fugitive"
      tone={iWon ? 'win' : 'lose'}
      onLeave={onLeave}
      onRestart={onRestart}
      celebrate={iWon}
      startCelebration={startCelebration}
    >
      <div className="fug-end">
        <header className="fug-end__head" data-role={fugitiveWon ? 'fugitive' : 'marshal'}>
          <span className="fug-end__icon">
            {fugitiveWon ? <Footprints size={26} aria-hidden /> : <Shield size={26} aria-hidden />}
          </span>
          <h2 id={TITLE_ID} className="fug-end__title">
            {fugitiveWon ? 'Fugitive หนีรอด' : 'Marshal จับได้'}
          </h2>
          <p className="fug-end__reason">{result.reason}</p>
        </header>

        <ul className="fug-end__players">
          {players.map((player) => (
            <PlayerRow
              key={player.id}
              playerId={player.id}
              name={player.name}
              role={player.role}
              won={result.winners.includes(player.id)}
            />
          ))}
        </ul>

        <section className="fug-end__trail" aria-label="เส้นทางหลบหนีทั้งหมด">
          <h3 className="fug-end__label">เส้นทางหลบหนีทั้งหมด</h3>
          <ol className="fug-end__slots">
            {gs.hideouts.map((slot) => {
              const sprints = slot.sprintValues ?? [];
              return (
                <li
                  key={slot.instanceId}
                  className="fug-end__slot"
                  data-found={(slot.revealed && slot.value !== 0 && slot.value !== 42) || undefined}
                >
                  <FugitiveCardFace value={slot.value} />
                  <span className="fug-end__note">{slotNote(slot.value, slot.revealed)}</span>
                  {sprints.length > 0 ? (
                    <span className="fug-end__sprints">
                      <Footprints size={10} aria-hidden />
                      {sprints.join(', ')}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </GameOverModal>
  );
}
