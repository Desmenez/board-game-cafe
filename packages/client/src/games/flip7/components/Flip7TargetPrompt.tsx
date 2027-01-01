import type { Flip7Action, Flip7Card, Flip7PendingActionView, Flip7PublicPlayer } from 'shared';
import { PlayerAvatar } from '../../../components/player-avatar';
import { GameCardImage } from '../../../components/ui';
import {
  cardImage,
  cardLabel,
  flip7TargetChoiceMeta,
  specialCardDescription,
  type Flip7SpecialUi,
} from '../lib/flip7Ui';

type PendingTargetAction = Extract<
  Flip7PendingActionView,
  { mode: 'action_target' | 'second_chance_gift' }
>;

type Props = {
  overlay: Flip7SpecialUi;
  pendingAction: PendingTargetAction;
  players: Flip7PublicPlayer[];
  tableLines: Record<string, Flip7Card[]>;
  myId: string;
  displayLineFor: (pid: string, fullLine: Flip7Card[]) => Flip7Card[];
  sendAction: (action: Flip7Action) => void;
};

/** A special card that needs a target: shown on the table, above everyone's lines. */
export function Flip7TargetPrompt({
  overlay,
  pendingAction: pa,
  players,
  tableLines,
  myId,
  displayLineFor,
  sendAction,
}: Props) {
  const title = overlay.titleOverride
    ? overlay.titleOverride
    : pa.mode === 'second_chance_gift'
      ? 'Second Chance ซ้ำ'
      : specialCardDescription(overlay.card).title;
  const mine = pa.sourcePlayerId === myId;
  const solePickSelf =
    pa.mode === 'action_target' &&
    pa.targetOptions.length === 1 &&
    pa.targetOptions[0]!.id === pa.sourcePlayerId;
  const rows = solePickSelf ? players.map((p) => ({ id: p.id, name: p.name })) : pa.targetOptions;

  return (
    <section className="f7-prompt" aria-label={title}>
      <div className="f7-prompt__head">
        <GameCardImage
          className="f7-prompt__card"
          src={cardImage(overlay.card)}
          alt={cardLabel(overlay.card)}
          aspectRatio={469 / 768}
          showZoom={false}
        />
        <div className="f7-prompt__copy">
          <h2 className="f7-prompt__title">{title}</h2>
          <p className="f7-prompt__who">
            <strong>{overlay.playerName}</strong> จั่วได้การ์ดพิเศษ
          </p>
          <p className="f7-prompt__body">
            {pa.mode === 'second_chance_gift'
              ? 'เลือกผู้เล่นคนอื่นที่ยังไม่มี Second Chance (เลือกตัวเองไม่ได้)'
              : specialCardDescription(overlay.card).body}
          </p>
        </div>
      </div>

      {solePickSelf ? (
        <p className="f7-prompt__note">
          เหลือคุณคนเดียวที่ยังเล่น — กดชื่อคุณเพื่อเลือกตัวเองเป็นเป้าหมาย
        </p>
      ) : null}

      <div className="f7-targets">
        {rows.map((o) => {
          const inChoice = pa.targetOptions.some((t) => t.id === o.id);
          const canPick = mine && inChoice && !(pa.mode === 'second_chance_gift' && o.id === myId);
          const meta = flip7TargetChoiceMeta(
            o.id,
            players,
            displayLineFor(o.id, tableLines[o.id] ?? []),
          );
          return (
            <button
              key={o.id}
              type="button"
              className="f7-target"
              disabled={!canPick}
              onClick={() => sendAction({ type: 'resolve_pending_action', targetPlayerId: o.id })}
            >
              <span className="f7-target__row">
                <PlayerAvatar playerId={o.id} name={o.name} size={28} decorative />
                <span>
                  {o.name}
                  {o.id === myId ? ' (คุณ)' : ''}
                </span>
              </span>
              {meta ? <span className="f7-target__meta">{meta}</span> : null}
            </button>
          );
        })}
      </div>

      {!mine ? <p className="f7-prompt__note">รอผู้เล่นที่จั่วได้เลือกเป้าหมาย</p> : null}
    </section>
  );
}
