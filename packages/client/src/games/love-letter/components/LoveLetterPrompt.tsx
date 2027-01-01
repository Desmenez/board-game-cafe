import type {
  LoveLetterAction,
  LoveLetterPendingAction,
  LoveLetterPlayerView,
  LoveLetterRole,
} from 'shared';
import { PlayerIdentity } from '../../../components/player-avatar';
import { CARD_IMAGE, CARD_LABEL, ROLE_EFFECT_HINT, roleLabel } from '../lib/cardMeta';
import { LoveLetterCardFace } from './LoveLetterCardFace';

const GUESS_OPTIONS: { rank: number; role: LoveLetterRole }[] = [
  { rank: 2, role: 'priest' },
  { rank: 3, role: 'baron' },
  { rank: 4, role: 'handmaid' },
  { rank: 5, role: 'prince' },
  { rank: 6, role: 'king' },
  { rank: 7, role: 'countess' },
  { rank: 8, role: 'princess' },
];

type Props = {
  pending: Exclude<LoveLetterPendingAction, { mode: 'choose_discard' }>;
  players: LoveLetterPlayerView['players'];
  myId: string;
  send: (action: LoveLetterAction) => void;
};

/**
 * The card effect being resolved, on the table: the actor picks here, everyone
 * else sees what is going on. Cancel / confirm live in the action bar.
 */
export function LoveLetterPrompt({ pending, players, myId, send }: Props) {
  const mine = pending.actorId === myId;
  const actor = players.find((p) => p.id === pending.actorId)?.name ?? 'ผู้เล่น';
  const role: LoveLetterRole =
    pending.mode === 'target_player'
      ? pending.effectRole
      : pending.mode === 'guard_guess'
        ? 'guard'
        : 'priest';

  let title: string;
  let body: string;
  if (pending.mode === 'target_player') {
    title = mine ? `เลือกเป้าหมาย — ${roleLabel(role)}` : `${actor} เล่น ${roleLabel(role)}`;
    body = mine ? ROLE_EFFECT_HINT[role] : 'กำลังเลือกเป้าหมาย…';
  } else if (pending.mode === 'guard_guess') {
    title = mine ? 'Guard — ทายเลขการ์ด' : `${actor} เล่น Guard`;
    body = mine
      ? `ทายว่า ${pending.targetName} ถือการ์ดเลขอะไร (ห้ามทาย 1)`
      : `เลือก ${pending.targetName} แล้ว — กำลังทายเลขการ์ด`;
  } else {
    title = mine ? 'Priest — แอบดูมือ' : `${actor} เล่น Priest`;
    body = mine
      ? `คุณเห็นการ์ดในมือของ ${pending.targetName} (ความลับ — อย่าเปิดเผย)`
      : `กำลังแอบดูมือของ ${pending.targetName} (ผลลัพธ์เป็นความลับ)`;
  }

  return (
    <section className="ll-prompt" aria-label={title}>
      <div className="ll-prompt__head">
        <img className="ll-prompt__art" src={CARD_IMAGE[role]} alt={roleLabel(role)} />
        <div className="ll-prompt__copy">
          <h2 className="ll-prompt__title">{title}</h2>
          <p className="ll-prompt__body">{body}</p>
          {pending.mode !== 'target_player' ? (
            <div className="ll-prompt__who">
              <PlayerIdentity playerId={pending.actorId} name={actor} avatarSize={28} />
              <span aria-hidden>→</span>
              <PlayerIdentity
                playerId={pending.targetPlayerId}
                name={pending.targetName}
                avatarSize={28}
              />
            </div>
          ) : !mine ? (
            <div className="ll-prompt__who">
              <PlayerIdentity playerId={pending.actorId} name={actor} avatarSize={28} />
            </div>
          ) : null}
        </div>
      </div>

      {mine && pending.mode === 'target_player' ? (
        pending.targets.length === 0 ? (
          <p className="ll-prompt__body">ไม่มีเป้าหมายให้เลือก</p>
        ) : (
          <ul className="ll-targets" aria-label="เป้าหมาย">
            {pending.targets.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  className="ll-target"
                  onClick={() => send({ type: 'resolve_target', targetPlayerId: t.id })}
                >
                  <PlayerIdentity playerId={t.id} name={t.name} avatarSize={36} />
                </button>
              </li>
            ))}
          </ul>
        )
      ) : null}

      {mine && pending.mode === 'guard_guess' ? (
        <ul className="ll-guess" aria-label="ทายเลขการ์ด">
          {GUESS_OPTIONS.map(({ rank, role: r }) => (
            <li key={rank}>
              <button
                type="button"
                className="ll-guess__opt"
                onClick={() => send({ type: 'resolve_guard_guess', rank })}
                aria-label={`ทาย ${CARD_LABEL[r]}`}
              >
                <img src={CARD_IMAGE[r]} alt="" />
                <span>
                  {rank} · {CARD_LABEL[r].replace(/ \(\d+\)$/, '')}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {mine && pending.mode === 'priest_peek' && pending.card ? (
        <div className="ll-peek">
          <LoveLetterCardFace card={pending.card} size="modal" />
          <p className="ll-peek__label">{roleLabel(pending.card.role)}</p>
        </div>
      ) : null}
    </section>
  );
}
