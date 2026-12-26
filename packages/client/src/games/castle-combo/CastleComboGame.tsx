import { useMemo, useState } from 'react';
import {
  CASTLE_COMBO_TITLE_TH,
  type CastleComboAction,
  type CastleComboCardDef,
  type CastleComboCoord,
  type CastleComboPlayerView,
  type CastleComboPublicPlacedCard,
  type CastleComboPublicSeat,
} from 'shared';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import {
  GameCardActionModal,
  GameOverModal,
  GamePlayHeader,
  GameShell,
} from '../../components/game-shell';
import { PlayerStatusRail } from '../../components/player-status';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import { formatCastleComboAbilityOption } from './abilityLabels';
import { CC_TITLE, ccCardBackUrl, ccCardUrl, ccImgOnError, ccTokenUrl } from './art';
import { DEFAULT_CASTLE_COMBO_LAYOUT } from './boardLayout';
import { buildCcRosterSeats } from './components/ccRosterSeats';
import { useCastleComboMotion } from './useCastleComboMotion';

type Props = {
  gameState: CastleComboPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

function scrollHint(def: CastleComboCardDef): string {
  const s = def.scoringScroll;
  if (s.if) return `${s.points} แต้มถ้า ${s.if}`;
  if (s.per) return `${s.points} แต้มต่อ ${s.per}`;
  return `${s.points} แต้ม`;
}

function abilityHint(def: CastleComboCardDef): string {
  if (def.discount) {
    const where =
      def.discount.appliesTo === 'any'
        ? 'ทุกใบ'
        : def.discount.appliesTo === 'castle'
          ? 'ปราสาท'
          : 'หมู่บ้าน';
    return `ส่วนลดถาวร −${def.discount.amount} ทอง (${where})`;
  }
  if (!def.ability) return 'ไม่มีผลทันที';
  return `ผลทันที: ${def.ability.type}`;
}

function adjacentNeighborSeats(
  players: readonly CastleComboPublicSeat[],
  myId: string,
): CastleComboPublicSeat[] {
  const n = players.length;
  const myIdx = players.findIndex((p) => p.id === myId);
  if (myIdx < 0 || n < 2) return [];
  const left = players[(myIdx - 1 + n) % n]!;
  const right = players[(myIdx + 1) % n]!;
  if (left.id === right.id) return [left];
  return [left, right];
}

function CardFace({
  def,
  widthRem,
  dimmed,
  onClick,
  selected,
  purseGold,
}: {
  def: CastleComboCardDef;
  widthRem: number;
  dimmed?: boolean;
  onClick?: () => void;
  selected?: boolean;
  purseGold?: number;
}) {
  const capacity = def.purseCapacity;
  const showPurse = purseGold != null && capacity != null && capacity > 0;
  const gold = purseGold ?? 0;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={cn(
        'relative overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-sm transition',
        onClick && 'hover:scale-[1.03] hover:shadow-md',
        selected && 'ring-2 ring-[var(--accent)]',
        dimmed && 'opacity-50',
      )}
      style={{ width: `${widthRem}rem` }}
      title={`${def.nameTh} · ${def.printedCost} ทอง`}
    >
      <img
        src={ccCardUrl(def.id)}
        alt={def.nameTh}
        className="block h-auto w-full"
        onError={ccImgOnError}
        draggable={false}
      />
      {showPurse ? (
        <span
          className="absolute bottom-1 left-1 inline-flex items-center gap-0.5 rounded bg-black/70 px-1 py-0.5 text-[0.65rem] font-semibold tabular-nums text-amber-100"
          title={`ทองในกระเป๋า ${gold}/${capacity}`}
        >
          <img
            src={ccTokenUrl('coin-1')}
            alt=""
            className="h-3 w-3 object-contain"
            onError={ccImgOnError}
            aria-hidden
          />
          {gold}/{capacity}
        </span>
      ) : null}
    </button>
  );
}

function FaceDownCard({
  widthRem,
  location,
}: {
  widthRem: number;
  location: 'castle' | 'village';
}) {
  return (
    <div
      className="overflow-hidden rounded-md border border-[var(--border-subtle)] shadow-sm"
      style={{ width: `${widthRem}rem` }}
    >
      <img
        src={ccCardBackUrl(location)}
        alt="คว่ำหน้า"
        className="block h-auto w-full"
        onError={ccImgOnError}
        draggable={false}
      />
    </div>
  );
}

export function CastleComboGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const layout = DEFAULT_CASTLE_COMBO_LAYOUT;
  const isGameOver = view.phase === 'game_over';
  const isMyTurn = view.currentPlayerId === myId && !isGameOver;
  const awaitingAbility = view.pendingAbility?.playerId === myId;
  useYourTurnToast(isMyTurn || awaitingAbility, !isGameOver);

  const rosterSeats = useMemo(() => buildCcRosterSeats(view, myId), [view, myId]);
  const motion = useCastleComboMotion(view);
  const you = view.you;
  const [preview, setPreview] = useState<CastleComboCardDef | null>(null);
  const [showDiscard, setShowDiscard] = useState<'castle' | 'village' | null>(null);
  const [faceUpMode, setFaceUpMode] = useState(true);
  const [selectedDisplay, setSelectedDisplay] = useState<0 | 1 | 2 | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<CastleComboCoord | null>(null);

  const send = (action: CastleComboAction) => sendAction(action);

  const messengerRow = view.messengerAt;
  const validSlots: CastleComboCoord[] = you?.validPlacements ?? [{ x: 0, y: 0 }];

  const canRecruit =
    isMyTurn &&
    view.phase === 'turn' &&
    (view.turnStep === 'key_or_recruit' || view.turnStep === 'place_card') &&
    !view.pendingAbility;

  const tryRecruit = () => {
    if (!canRecruit || selectedDisplay == null || selectedSlot == null) return;
    send({
      type: 'recruit',
      displayIndex: selectedDisplay,
      faceUp: faceUpMode,
      x: selectedSlot.x,
      y: selectedSlot.y,
    });
    setSelectedDisplay(null);
    setSelectedSlot(null);
  };

  const subtitle = isGameOver
    ? 'เกมจบแล้ว'
    : `Messenger ที่${messengerRow === 'castle' ? 'ปราสาท' : 'หมู่บ้าน'} · ${view.lastEvent}`;

  const iWon = Boolean(view.result?.winners.includes(myId));

  return (
    <GameShell className="cc-page">
      <GamePlayHeader
        title={CC_TITLE}
        subtitle={subtitle}
        onLeave={onLeave}
        onRestart={onRestart}
        leaveLabel={isGameOver ? 'full' : 'short'}
        trailing={
          <span className="flex items-center gap-2">
            <GameSoundButton sound={motion.sound} mute={motion.mute} />
            {you ? (
              <span className="inline-flex items-center gap-1 text-sm tabular-nums">
                <img
                  src={ccTokenUrl('coin-5')}
                  alt=""
                  className="h-5 w-5 object-contain"
                  onError={ccImgOnError}
                />
                {you.gold}
                <img
                  src={ccTokenUrl('key-3')}
                  alt=""
                  className="ml-1 h-5 w-5 object-contain"
                  onError={ccImgOnError}
                />
                {you.keys}
              </span>
            ) : null}
          </span>
        }
      />

      <PlayerStatusRail
        myId={myId}
        ariaLabel="สถานะผู้เล่น Castle Combo"
        seats={rosterSeats}
        storageKey="castle-combo.player-status.compact"
      />

      <section
        className="card space-y-4 p-3 sm:p-4"
        data-cc-table
        style={{ padding: `${layout.tablePadRem}rem` }}
      >
        {/* Castle market */}
        <MarketRow
          label="ปราสาท"
          location="castle"
          cards={view.castleDisplay}
          messengerHere={messengerRow === 'castle'}
          layout={layout}
          interactive={canRecruit && messengerRow === 'castle'}
          selectedIndex={messengerRow === 'castle' ? selectedDisplay : null}
          onSelect={(i) => {
            setSelectedDisplay(i);
            setPreview(view.castleDisplay[i] ?? null);
          }}
          onPreview={setPreview}
          onOpenDiscard={() => setShowDiscard('castle')}
          discardCount={view.castleDiscard.length}
          deckCount={view.castleDeckCount}
        />

        {/* Village market */}
        <MarketRow
          label="หมู่บ้าน"
          location="village"
          cards={view.villageDisplay}
          messengerHere={messengerRow === 'village'}
          layout={layout}
          interactive={canRecruit && messengerRow === 'village'}
          selectedIndex={messengerRow === 'village' ? selectedDisplay : null}
          onSelect={(i) => {
            setSelectedDisplay(i);
            setPreview(view.villageDisplay[i] ?? null);
          }}
          onPreview={setPreview}
          onOpenDiscard={() => setShowDiscard('village')}
          discardCount={view.villageDiscard.length}
          deckCount={view.villageDeckCount}
        />

        {canRecruit ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
            {!view.keySpentThisTurn && you && you.keys > 0 ? (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={view.messengerLocked}
                  onClick={() => {
                    setSelectedDisplay(null);
                    send({ type: 'spend_key', mode: 'move_messenger' });
                  }}
                >
                  ใช้กุญแจ: ย้าย Messenger
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setSelectedDisplay(null);
                    send({ type: 'spend_key', mode: 'refresh_display' });
                  }}
                >
                  ใช้กุญแจ: รีเฟรชแถว
                </Button>
              </>
            ) : null}
            <Button
              type="button"
              size="sm"
              variant={faceUpMode ? 'primary' : 'secondary'}
              onClick={() => setFaceUpMode(true)}
            >
              รับเข้าวัง (หงาย)
            </Button>
            <Button
              type="button"
              size="sm"
              variant={!faceUpMode ? 'primary' : 'secondary'}
              onClick={() => setFaceUpMode(false)}
            >
              คว่ำหน้า (+6ทอง +2กุญแจ)
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={selectedDisplay == null || selectedSlot == null}
              onClick={tryRecruit}
            >
              ยืนยันวางใบ
            </Button>
          </div>
        ) : null}

        {/* Your tableau */}
        <div>
          <h3 className="mb-2 text-sm font-medium text-[var(--text-muted)]">ตารางของคุณ</h3>
          <TableauGrid
            cards={you?.tableau ?? []}
            validSlots={canRecruit ? validSlots : []}
            selectedSlot={selectedSlot}
            onSelectSlot={setSelectedSlot}
            layout={layout}
            onPreview={(card) => {
              if (card.def) setPreview(card.def);
            }}
          />
        </div>

        {/* Opponents tableaus (compact) */}
        <div className="grid gap-3 sm:grid-cols-2">
          {view.players
            .filter((p) => p.id !== myId)
            .map((p) => (
              <div key={p.id}>
                <h3 className="mb-1 text-xs text-[var(--text-muted)]">{p.name}</h3>
                <TableauGrid
                  cards={p.tableau}
                  validSlots={[]}
                  selectedSlot={null}
                  onSelectSlot={() => {}}
                  layout={{ ...layout, cardWidthRem: layout.cardWidthRem * 0.72 }}
                  onPreview={(card) => {
                    if (card.def) setPreview(card.def);
                  }}
                />
              </div>
            ))}
        </div>
      </section>

      {/* Preview panel */}
      {preview ? (
        <div className="card flex flex-wrap gap-3 p-3">
          <CardFace def={preview} widthRem={layout.cardWidthRem * 1.35} />
          <div className="min-w-[12rem] flex-1 space-y-1 text-sm">
            <p className="text-base font-semibold">
              {preview.nameTh} <span className="text-[var(--text-muted)]">({preview.nameEn})</span>
            </p>
            <p>ราคาพิมพ์ {preview.printedCost} ทอง</p>
            <p>{abilityHint(preview)}</p>
            <p>สกอร์: {scrollHint(preview)}</p>
            {preview.purseCapacity != null ? (
              <p>กระเป๋าสูงสุด {preview.purseCapacity} ทอง</p>
            ) : null}
            <Button type="button" size="sm" variant="secondary" onClick={() => setPreview(null)}>
              ปิด
            </Button>
          </div>
        </div>
      ) : null}

      {/* Ability modals */}
      {view.pendingAbility?.kind === 'choice' && view.pendingAbility.playerId === myId ? (
        <GameCardActionModal
          open
          titleId="cc-ability-choice"
          title="เลือกความสามารถ"
          description={CASTLE_COMBO_TITLE_TH}
          cardSrc={ccCardUrl(view.pendingAbility.defId)}
          cardAlt={view.pendingAbility.defId}
          dismissible={false}
          onOpenChange={() => {}}
          footer={
            <div className="flex flex-col gap-2">
              {view.pendingAbility.options.map((opt, i) => (
                <Button
                  key={i}
                  type="button"
                  onClick={() => send({ type: 'choose_ability_option', optionIndex: i })}
                >
                  {formatCastleComboAbilityOption(opt)}
                </Button>
              ))}
            </div>
          }
        >
          <p className="text-sm text-[var(--text-muted)]">เลือกหนึ่งอย่าง</p>
        </GameCardActionModal>
      ) : null}

      {view.pendingAbility?.kind === 'neighbor' && view.pendingAbility.playerId === myId ? (
        <GameCardActionModal
          open
          titleId="cc-ability-neighbor"
          title="เลือกเพื่อนบ้าน"
          description="ซ้ายหรือขวา"
          cardSrc={ccCardUrl(view.pendingAbility.defId)}
          cardAlt={view.pendingAbility.defId}
          dismissible={false}
          onOpenChange={() => {}}
          footer={
            <div className="flex flex-wrap gap-2">
              {adjacentNeighborSeats(view.players, myId).map((p) => (
                <Button
                  key={p.id}
                  type="button"
                  onClick={() => send({ type: 'choose_neighbor', neighborId: p.id })}
                >
                  {p.name}
                </Button>
              ))}
            </div>
          }
        >
          <p className="text-sm">เลือกผู้เล่นซ้ายหรือขวา</p>
        </GameCardActionModal>
      ) : null}

      {view.pendingAbility?.kind === 'discard_display' && view.pendingAbility.playerId === myId ? (
        <GameCardActionModal
          open
          titleId="cc-ability-discard"
          title="เลือกใบจากแถวเพื่อทิ้ง"
          description={view.pendingAbility.location === 'castle' ? 'ปราสาท' : 'หมู่บ้าน'}
          cardSrc={ccCardUrl(view.pendingAbility.defId)}
          cardAlt={view.pendingAbility.defId}
          dismissible={false}
          onOpenChange={() => {}}
          footer={
            <div className="flex flex-wrap gap-2">
              {(view.pendingAbility.location === 'castle'
                ? view.castleDisplay
                : view.villageDisplay
              ).map((def, i) => (
                <Button
                  key={def.id}
                  type="button"
                  onClick={() =>
                    send({ type: 'choose_display_discard', displayIndex: i as 0 | 1 | 2 })
                  }
                >
                  {def.nameTh} ({def.printedCost})
                </Button>
              ))}
            </div>
          }
        >
          <p className="text-sm">ได้ทองเท่ากับราคาพิมพ์ของใบที่ทิ้ง</p>
        </GameCardActionModal>
      ) : null}

      {showDiscard ? (
        <GameCardActionModal
          open
          titleId="cc-discard-viewer"
          title={`กองทิ้ง${showDiscard === 'castle' ? 'ปราสาท' : 'หมู่บ้าน'}`}
          description="สาธารณะ"
          cardSrc={ccCardBackUrl(showDiscard)}
          cardAlt="card back"
          onOpenChange={(open) => {
            if (!open) setShowDiscard(null);
          }}
          footer={
            <Button type="button" variant="secondary" onClick={() => setShowDiscard(null)}>
              ปิด
            </Button>
          }
        >
          <div className="flex max-h-[50vh] flex-wrap gap-2 overflow-auto">
            {(showDiscard === 'castle' ? view.castleDiscard : view.villageDiscard).map((def) => (
              <CardFace key={def.id} def={def} widthRem={3.6} onClick={() => setPreview(def)} />
            ))}
            {(showDiscard === 'castle' ? view.castleDiscard : view.villageDiscard).length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">ว่าง</p>
            ) : null}
          </div>
        </GameCardActionModal>
      ) : null}

      {isGameOver ? (
        <GameOverModal
          titleId="cc-game-over-title"
          gameId="castle-combo"
          tone={iWon ? 'win' : 'lose'}
          onLeave={onLeave}
          onRestart={onRestart}
        >
          <h2 id="cc-game-over-title" className="font-display text-xl font-extrabold">
            {iWon ? 'คุณชนะ!' : 'เกมจบแล้ว'}
          </h2>
          <p className="mb-3 text-sm text-[var(--text-muted)]">{view.result?.reason}</p>
          <div className="space-y-3 text-sm">
            {(view.scores ?? []).map((s) => (
              <div
                key={s.playerId}
                className={cn(
                  'rounded-md border border-[var(--border-subtle)] p-2',
                  view.winners.includes(s.playerId) && 'ring-1 ring-[var(--accent)]',
                )}
              >
                <p className="font-medium">
                  {s.name} — {s.total} แต้ม
                  {view.winners.includes(s.playerId) ? ' ★' : ''}
                </p>
                <p className="text-[var(--text-muted)]">
                  ม้วนสกอร์ {s.scrollPoints} · กุญแจ {s.keyPoints} · ทองเหลือ {s.leftoverGold}
                </p>
                <ul className="mt-1 max-h-28 overflow-auto text-xs text-[var(--text-muted)]">
                  {s.lines.map((line) => (
                    <li key={`${s.playerId}-${line.defId}-${line.points}`}>
                      {line.nameTh}: +{line.points}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </GameOverModal>
      ) : null}
    </GameShell>
  );
}

function MarketRow({
  label,
  location,
  cards,
  messengerHere,
  layout,
  interactive,
  selectedIndex,
  onSelect,
  onPreview,
  onOpenDiscard,
  discardCount,
  deckCount,
}: {
  label: string;
  location: 'castle' | 'village';
  cards: CastleComboCardDef[];
  messengerHere: boolean;
  layout: typeof DEFAULT_CASTLE_COMBO_LAYOUT;
  interactive: boolean;
  selectedIndex: 0 | 1 | 2 | null;
  onSelect: (i: 0 | 1 | 2) => void;
  onPreview: (def: CastleComboCardDef) => void;
  onOpenDiscard: () => void;
  discardCount: number;
  deckCount: number;
}) {
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-medium">{label}</h3>
        {messengerHere ? (
          <img
            src={ccTokenUrl('messenger')}
            alt="Messenger"
            className="object-contain"
            style={{
              width: `${layout.messengerSizeRem}rem`,
              height: `${layout.messengerSizeRem}rem`,
            }}
            onError={ccImgOnError}
          />
        ) : null}
        <span className="text-xs text-[var(--text-muted)]">กอง {deckCount}</span>
        <Button type="button" size="sm" variant="ghost" onClick={onOpenDiscard}>
          ทิ้ง ({discardCount})
        </Button>
      </div>
      <div className="flex flex-wrap items-end" style={{ gap: `${layout.marketGapRem}rem` }}>
        {cards.map((def, i) => (
          <CardFace
            key={`${def.id}-${i}`}
            def={def}
            widthRem={layout.cardWidthRem}
            selected={selectedIndex === i}
            onClick={interactive ? () => onSelect(i as 0 | 1 | 2) : () => onPreview(def)}
          />
        ))}
        {cards.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">แถวนี้ถูกลบแล้ว</p>
        ) : null}
        {!messengerHere ? (
          <FaceDownCard widthRem={layout.cardWidthRem * 0.55} location={location} />
        ) : null}
      </div>
    </div>
  );
}

function TableauGrid({
  cards,
  validSlots,
  selectedSlot,
  onSelectSlot,
  layout,
  onPreview,
}: {
  cards: CastleComboPublicPlacedCard[];
  validSlots: CastleComboCoord[];
  selectedSlot: CastleComboCoord | null;
  onSelectSlot: (c: CastleComboCoord) => void;
  layout: typeof DEFAULT_CASTLE_COMBO_LAYOUT;
  onPreview: (card: CastleComboPublicPlacedCard) => void;
}) {
  const coords = [...cards.map((c) => ({ x: c.x, y: c.y })), ...validSlots];
  const xs = coords.map((c) => c.x);
  const ys = coords.map((c) => c.y);
  const minX = xs.length ? Math.min(...xs) : 0;
  const maxX = xs.length ? Math.max(...xs) : 0;
  const minY = ys.length ? Math.min(...ys) : 0;
  const maxY = ys.length ? Math.max(...ys) : 0;

  const cells: { x: number; y: number }[] = [];
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      cells.push({ x, y });
    }
  }
  if (cells.length === 0) cells.push({ x: 0, y: 0 });

  const cols = maxX - minX + 1;

  return (
    <div
      className="grid w-fit"
      style={{
        gridTemplateColumns: `repeat(${cols}, ${layout.cardWidthRem}rem)`,
        gap: `${layout.tableauGapRem}rem`,
      }}
    >
      {cells.map((cell) => {
        const card = cards.find((c) => c.x === cell.x && c.y === cell.y);
        const slot = validSlots.find((s) => s.x === cell.x && s.y === cell.y);
        const selected =
          selectedSlot != null && selectedSlot.x === cell.x && selectedSlot.y === cell.y;

        if (card) {
          if (card.faceUp && card.def) {
            const showPurseBadge =
              (card.def.purseCapacity != null && card.def.purseCapacity > 0) || card.purseGold > 0;
            return (
              <CardFace
                key={card.instanceId}
                def={card.def}
                widthRem={layout.cardWidthRem}
                purseGold={showPurseBadge ? card.purseGold : undefined}
                onClick={() => onPreview(card)}
              />
            );
          }
          return (
            <FaceDownCard key={card.instanceId} widthRem={layout.cardWidthRem} location="castle" />
          );
        }

        if (slot) {
          return (
            <button
              key={`slot-${cell.x}-${cell.y}`}
              type="button"
              onClick={() => onSelectSlot(slot)}
              className={cn(
                'flex items-center justify-center rounded-md border-2 border-dashed border-[var(--border-subtle)] text-xs text-[var(--text-muted)]',
                selected && 'border-[var(--accent)] bg-[var(--accent)]/10',
              )}
              style={{ width: `${layout.cardWidthRem}rem`, aspectRatio: '429/600' }}
            >
              วาง
            </button>
          );
        }

        return (
          <div
            key={`empty-${cell.x}-${cell.y}`}
            style={{ width: `${layout.cardWidthRem}rem`, aspectRatio: '429/600' }}
          />
        );
      })}
    </div>
  );
}
