import { useState } from 'react';
import type { SkullDisc, SkullPlayerView, SkullRoundOutcome } from 'shared';
import { GameDialog } from '../../../components/game-kit';
import { PlayerIdentity } from '../../../components/player-avatar';
import { Button } from '../../../components/ui';
import { skullDiscLabelTh, skullHandDiscUrl } from '../art';

type Props = {
  view: SkullPlayerView;
  myId: string;
  onConfirmRandom: () => void;
  onChooseDiscard: (discId: string) => void;
  onAckReveal: () => void;
};

function seatName(view: SkullPlayerView, id: string) {
  return view.seats.find((s) => s.id === id)?.name ?? id;
}

function withYou(name: string, id: string, myId: string) {
  return id === myId ? `${name} (คุณ)` : name;
}

function failureMeta(
  view: SkullPlayerView,
  outcome: Pick<Extract<SkullRoundOutcome, { kind: 'failure' }>, 'challengerId' | 'skullOwnerId'>,
  myId: string,
) {
  const challengerId = outcome.challengerId;
  const ownerId = outcome.skullOwnerId;
  const challengerName = withYou(seatName(view, challengerId), challengerId, myId);
  const ownerName = withYou(seatName(view, ownerId), ownerId, myId);
  const ownSkull = challengerId === ownerId;

  return {
    lead: ownSkull
      ? `${challengerName} พลิกเจอ skull ของตัวเอง`
      : `${challengerName} พลิกเจอ skull ของ ${ownerName}`,
    mode: ownSkull ? ('choose' as const) : ('random' as const),
    actorId: ownSkull ? challengerId : ownerId,
    waitHint: ownSkull
      ? `รอ ${challengerName} เลือกดิสก์ที่จะทิ้ง…`
      : `รอ ${ownerName} สุ่มทิ้งดิสก์ของคุณ…`,
    challengerId,
    ownerId,
    challengerName,
    ownerName,
    ownSkull,
  };
}

function DiscGrid({
  discs,
  discardedId,
  selectedId,
  onSelect,
}: {
  discs: SkullDisc[];
  discardedId?: string | null;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}) {
  const selectable = onSelect != null;
  return (
    <div
      className="skull-discs"
      role="group"
      aria-label={selectable ? 'เลือกดิสก์ที่จะทิ้ง' : 'ดิสก์ของ Challenger'}
    >
      {discs.map((disc) => {
        const discarded = discardedId === disc.id;
        const img = (
          <img src={skullHandDiscUrl(disc)} alt={skullDiscLabelTh(disc)} draggable={false} />
        );
        return selectable ? (
          <button
            key={disc.id}
            type="button"
            className="skull-discs__disc"
            aria-pressed={selectedId === disc.id}
            onClick={() => onSelect(disc.id)}
          >
            {img}
          </button>
        ) : (
          <div key={disc.id} className="skull-discs__disc" data-discarded={discarded}>
            {img}
            {discarded ? <span className="skull-discs__mark">ถูกสุ่มทิ้ง</span> : null}
          </div>
        );
      })}
    </div>
  );
}

export function SkullDiscardDialog({
  view,
  myId,
  onConfirmRandom,
  onChooseDiscard,
  onAckReveal,
}: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const outcome = view.roundOutcome;
  const reveal = view.discardReveal;
  const isReveal = view.phase === 'discard_reveal' && reveal != null;
  const isChoose = view.phase === 'choose_discard' && outcome?.kind === 'failure';

  if (!isReveal && !isChoose) return null;

  const meta =
    outcome?.kind === 'failure'
      ? failureMeta(view, outcome, myId)
      : reveal
        ? failureMeta(view, reveal, myId)
        : null;
  if (!meta) return null;

  const isActor = myId === meta.actorId;
  const canRandom = isChoose && isActor && view.you.mustConfirmRandomDiscard;
  const choosePool = isChoose && meta.mode === 'choose' && isActor ? view.you.discardPool : null;
  const atRiskPool =
    isChoose && meta.mode === 'random' && myId === meta.challengerId ? view.you.discardPool : null;
  const shown = isReveal && !reveal.facesHidden && reveal.pool && reveal.discarded ? reveal : null;
  const picked = choosePool?.find((d) => d.id === selectedId) ?? null;

  let noteTitle: string;
  let noteBody: string;
  if (isReveal) {
    noteTitle = shown?.discarded ? `ทิ้ง${skullDiscLabelTh(shown.discarded)}` : 'สุ่มทิ้งดิสก์แล้ว';
    noteBody = shown
      ? 'ใบนี้ถูกสุ่มทิ้งจากมือ/กองของคุณ — คนอื่นมองไม่เห็นหน้า'
      : `${meta.challengerName} เสียดิสก์ 1 ใบแบบลับ (ไม่เปิดเผยหน้า)`;
  } else if (meta.mode === 'random') {
    noteTitle = 'สุ่มทิ้งดิสก์ของ Challenger';
    noteBody = canRandom
      ? 'คุณเป็นเจ้าของ skull — สุ่มทิ้ง 1 ใบของ Challenger โดยไม่เปิดดู'
      : myId === meta.challengerId
        ? 'ดิสก์ของคุณด้านล่าง — รอเจ้าของ skull สุ่มทิ้ง 1 ใบโดยไม่เปิดดู'
        : `${meta.ownerName} จะสุ่มทิ้ง 1 ใบของ ${meta.challengerName} โดยไม่เปิดดู`;
  } else {
    noteTitle = 'เลือกดิสก์ที่จะทิ้ง';
    noteBody = choosePool
      ? 'เลือก 1 ใบจากมือ/กองของคุณ (คนอื่นมองไม่เห็นหน้า)'
      : `รอ ${meta.challengerName} เลือกดิสก์แบบลับ…`;
  }

  let actions;
  if (canRandom) {
    actions = (
      <Button type="button" size="lg" onClick={onConfirmRandom}>
        สุ่มทิ้ง
      </Button>
    );
  } else if (choosePool) {
    actions = (
      <Button
        type="button"
        size="lg"
        disabled={!picked}
        onClick={() => {
          if (!picked) return;
          onChooseDiscard(picked.id);
          setSelectedId(null);
        }}
      >
        {picked ? `ทิ้ง${skullDiscLabelTh(picked)}` : 'เลือกดิสก์ก่อนทิ้ง'}
      </Button>
    );
  } else if (isReveal) {
    actions = (
      <Button type="button" size="lg" disabled={!view.you.canAct} onClick={onAckReveal}>
        {view.result ? 'ดูผลเกม' : 'รับทราบ'}
      </Button>
    );
  }

  return (
    <GameDialog
      open
      onClose={() => {}}
      dismissible={false}
      className="skull-discard"
      title={isReveal ? 'สุ่มทิ้งแล้ว' : 'เจอ Skull!'}
      description={meta.lead}
      actions={actions}
    >
      <div className="skull-discard__who" aria-label="ใครทำอะไรใส่ใคร">
        <div className="skull-discard__party">
          <span className="skull-discard__role">Challenger</span>
          <PlayerIdentity
            playerId={meta.challengerId}
            name={meta.challengerName}
            avatarSize={40}
            secondary={meta.ownSkull ? 'พลิก skull ของตัวเอง' : 'พลิกเจอ skull'}
          />
        </div>
        {!meta.ownSkull ? (
          <>
            <span className="skull-discard__arrow" aria-hidden>
              →
            </span>
            <div className="skull-discard__party">
              <span className="skull-discard__role">เจ้าของ Skull</span>
              <PlayerIdentity
                playerId={meta.ownerId}
                name={meta.ownerName}
                avatarSize={40}
                secondary={isReveal ? 'สุ่มทิ้งแล้ว' : 'ถูกพลิกเจอ · สุ่มทิ้ง'}
              />
            </div>
          </>
        ) : null}
      </div>

      <div className="skull-discard__note">
        <strong>{noteTitle}</strong>
        <span>{noteBody}</span>
      </div>

      {atRiskPool ? <DiscGrid discs={atRiskPool} /> : null}
      {choosePool ? (
        <DiscGrid discs={choosePool} selectedId={selectedId} onSelect={setSelectedId} />
      ) : null}
      {shown?.pool ? <DiscGrid discs={shown.pool} discardedId={shown.discarded?.id} /> : null}

      {!actions ? (
        <p className="skull-discard__wait" role="status">
          {meta.waitHint}
        </p>
      ) : null}
    </GameDialog>
  );
}
