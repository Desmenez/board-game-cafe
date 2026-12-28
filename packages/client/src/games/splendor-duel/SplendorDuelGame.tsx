import { useEffect, useMemo, useState } from 'react';
import {
  SD_GEM_COLORS,
  SD_MAX_TOKENS_IN_HAND,
  SD_TOKEN_COLORS,
  SD_VICTORY_COLOR_PRESTIGE,
  SD_VICTORY_CROWNS,
  SD_VICTORY_PRESTIGE,
  sdAssociateTargets,
  sdCanPurchaseCard,
  sdCardDef,
  sdEffectiveCost,
  sdGoldCells,
  sdIsValidLineTake,
  sdStealableColors,
  sdTokenTotal,
  SPLENDOR_DUEL_TITLE,
  type SdCardDef,
  type SdCardLevel,
  type SdGemColor,
  type SdPublicSeat,
  type SdSeat,
  type SdTokenColor,
  type SplendorDuelAction,
  type SplendorDuelPlayerView,
} from 'shared';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import {
  GameCardActionModal,
  GameOverModal,
  GamePlayHeader,
  GameShell,
} from '../../components/game-shell';
import { PLAYER_HAND_DOCK_RESERVE_PX, PlayerHand } from '../../components/player-hand';
import { PlayerIdentity } from '../../components/player-avatar';
import { PlayerStatusRail } from '../../components/player-status';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import {
  SD_PHASE_LABEL,
  SD_TITLE_TH,
  SD_VICTORY_LABEL,
  sdGemLabel,
  sdTokenLabel,
  sdPlaceholderCardSrc,
  sdCardImageUrl,
} from './art';
import { DEFAULT_SPLENDOR_DUEL_LAYOUT } from './boardLayout';
import { SdBoard } from './components/SdBoard';
import { SdCard } from './components/SdCard';
import { SdPurchased } from './components/SdPurchased';
import { SdPyramid } from './components/SdPyramid';
import { SdVictoryTile } from './components/SdVictoryTile';
import { buildSdRosterSeats } from './components/sdRosterSeats';
import { SdToken } from './components/SdToken';
import { useSplendorDuelMotion } from './useSplendorDuelMotion';

type Props = {
  gameState: SplendorDuelPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

type Coord = { row: number; col: number };
type MainMode = 'none' | 'take' | 'reserve' | 'purchase' | 'privilege';

function coordKey(c: Coord): string {
  return `${c.row},${c.col}`;
}

function publicSeatToSdSeat(seat: SdPublicSeat): SdSeat {
  return {
    id: seat.id,
    name: seat.name,
    tokens: { ...seat.tokens },
    privileges: seat.privileges,
    purchased: seat.purchased.map((c) => ({ ...c })),
    reserved: [],
    royals: [...seat.royals],
    crowns: seat.crowns,
  };
}

function VictoryProgress({ you }: { you: SdPublicSeat }) {
  const maxColor = Math.max(...SD_GEM_COLORS.map((c) => you.colorPrestige[c] ?? 0));
  const bestColor = SD_GEM_COLORS.find((c) => (you.colorPrestige[c] ?? 0) === maxColor);

  return (
    <div className="card grid gap-2 p-3 text-xs sm:grid-cols-3">
      <div>
        <p className="mb-1 text-[var(--text-muted)]">ศักดิ์ศรี</p>
        <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-surface)]">
          <div
            className="h-full bg-amber-500 transition-all"
            style={{ width: `${Math.min(100, (you.prestige / SD_VICTORY_PRESTIGE) * 100)}%` }}
          />
        </div>
        <p className="mt-0.5 font-semibold tabular-nums">
          {you.prestige}/{SD_VICTORY_PRESTIGE}
        </p>
      </div>
      <div>
        <p className="mb-1 text-[var(--text-muted)]">มงกุฎ</p>
        <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-surface)]">
          <div
            className="h-full bg-violet-500 transition-all"
            style={{ width: `${Math.min(100, (you.crowns / SD_VICTORY_CROWNS) * 100)}%` }}
          />
        </div>
        <p className="mt-0.5 font-semibold tabular-nums">
          {you.crowns}/{SD_VICTORY_CROWNS}
        </p>
      </div>
      <div>
        <p className="mb-1 text-[var(--text-muted)]">
          คะแนนสีเดียว{bestColor ? ` (${sdGemLabel(bestColor)})` : ''}
        </p>
        <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-surface)]">
          <div
            className="h-full bg-emerald-500 transition-all"
            style={{
              width: `${Math.min(100, (maxColor / SD_VICTORY_COLOR_PRESTIGE) * 100)}%`,
            }}
          />
        </div>
        <p className="mt-0.5 font-semibold tabular-nums">
          {maxColor}/{SD_VICTORY_COLOR_PRESTIGE}
        </p>
      </div>
    </div>
  );
}

function ProgressBlock({ you }: { you: SdPublicSeat }) {
  return <VictoryProgress you={you} />;
}

export function SplendorDuelGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const layout = DEFAULT_SPLENDOR_DUEL_LAYOUT;
  const isGameOver = view.phase === 'game_over';
  const awaitingMe = view.canAct && !isGameOver;
  useYourTurnToast(awaitingMe, !isGameOver);

  const rosterSeats = useMemo(() => buildSdRosterSeats(view, myId), [view, myId]);
  const motion = useSplendorDuelMotion(view);

  const you = view.you;
  const opponent = view.players.find((p) => p.id !== myId) ?? null;

  const [mainMode, setMainMode] = useState<MainMode>('none');
  const [selectedCells, setSelectedCells] = useState<Coord[]>([]);
  const [reservePick, setReservePick] = useState<{
    source: 'pyramid' | 'deck';
    level: SdCardLevel;
    index?: number;
  } | null>(null);
  const [purchasePick, setPurchasePick] = useState<{
    source: 'pyramid' | 'reserved';
    level?: SdCardLevel;
    index?: number;
    cardId?: string;
  } | null>(null);
  const [associateOverlayId, setAssociateOverlayId] = useState<string | null>(null);
  const [discardDraft, setDiscardDraft] = useState<Partial<Record<SdTokenColor, number>>>({});

  useEffect(() => {
    setMainMode('none');
    setSelectedCells([]);
    setReservePick(null);
    setPurchasePick(null);
    setAssociateOverlayId(null);
    setDiscardDraft({});
  }, [view.eventSeq, view.phase, view.turnStep]);

  const send = (action: SplendorDuelAction) => sendAction(action);

  const mustReplenishOnly =
    view.phase === 'turn' &&
    awaitingMe &&
    view.turnStep === 'optional' &&
    !view.canMandatory.takeTokens &&
    !view.canMandatory.reserve &&
    !view.canMandatory.purchase &&
    view.bagCount > 0 &&
    !view.replenishedThisTurn;

  const selectedCellSet = useMemo(() => new Set(selectedCells.map(coordKey)), [selectedCells]);

  const goldCellSet = useMemo(() => {
    if (mainMode !== 'reserve' || !reservePick) return undefined;
    const cells = sdGoldCells(view.board);
    return new Set(cells.map(coordKey));
  }, [mainMode, reservePick, view.board]);

  const boardLegalSet = useMemo(() => {
    const set = new Set<string>();
    if (view.phase === 'choose_take_gem' && awaitingMe) {
      for (const c of view.legalBoardCells) set.add(coordKey(c));
      return set;
    }
    if (mainMode === 'privilege' && awaitingMe && view.turnStep === 'optional') {
      for (let r = 0; r < 5; r += 1) {
        for (let c = 0; c < 5; c += 1) {
          const cell = view.board[r]![c];
          if (cell != null && cell !== 'gold') set.add(`${r},${c}`);
        }
      }
    }
    if (mainMode === 'take' && awaitingMe) {
      for (let r = 0; r < 5; r += 1) {
        for (let c = 0; c < 5; c += 1) {
          const cell = view.board[r]![c];
          if (cell != null && cell !== 'gold') set.add(`${r},${c}`);
        }
      }
    }
    return set;
  }, [view, awaitingMe, mainMode]);

  const takeValid = useMemo(
    () => sdIsValidLineTake(view.board, selectedCells),
    [view.board, selectedCells],
  );

  const affordableIds = useMemo(() => {
    if (!you || mainMode !== 'purchase') return undefined;
    const seat = publicSeatToSdSeat(you);
    const ids = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      for (const def of view.pyramid[level]) {
        if (def && sdCanPurchaseCard(seat, def.id)) ids.add(def.id);
      }
    }
    for (const def of you.reserved ?? []) {
      if (sdCanPurchaseCard(seat, def.id)) ids.add(def.id);
    }
    return ids;
  }, [you, view.pyramid, mainMode]);

  const purchasePreview = useMemo(() => {
    if (!you || !purchasePick) return null;
    let cardId: string | undefined;
    if (purchasePick.source === 'reserved') cardId = purchasePick.cardId;
    else if (purchasePick.level != null && purchasePick.index != null) {
      const def = view.pyramid[purchasePick.level][purchasePick.index];
      cardId = def?.id;
    }
    if (!cardId) return null;
    const seat = publicSeatToSdSeat(you);
    return sdEffectiveCost(cardId, seat);
  }, [you, purchasePick, view.pyramid]);

  const reservedCards = you?.reserved ?? [];
  const showHand = reservedCards.length > 0;

  const onCellClick = (row: number, col: number) => {
    if (!awaitingMe) return;

    if (view.phase === 'choose_take_gem') {
      send({ type: 'choose_board_token', row, col });
      return;
    }

    if (mainMode === 'privilege') {
      const cell = view.board[row]?.[col];
      if (cell == null || cell === 'gold') return;
      send({ type: 'use_privilege', row, col });
      return;
    }

    if (mainMode === 'reserve' && reservePick) {
      if (view.board[row]?.[col] !== 'gold') return;
      send({
        type: 'reserve',
        source: reservePick.source,
        level: reservePick.level,
        index: reservePick.index,
        goldRow: row,
        goldCol: col,
      });
      return;
    }

    if (mainMode === 'take') {
      const cell = view.board[row]?.[col];
      if (cell == null || cell === 'gold') return;
      const key = coordKey({ row, col });
      setSelectedCells((prev) => {
        const exists = prev.some((p) => coordKey(p) === key);
        if (exists) return prev.filter((p) => coordKey(p) !== key);
        if (prev.length >= 3) return prev;
        return [...prev, { row, col }];
      });
    }
  };

  const confirmTake = () => {
    if (!takeValid) return;
    send({ type: 'take_tokens', cells: selectedCells });
  };

  const confirmPurchase = () => {
    if (!purchasePick) return;
  };

  const onPyramidReserve = (level: SdCardLevel, index: number) => {
    setReservePick({ source: 'pyramid', level, index });
  };

  const onDeckReserve = (level: SdCardLevel) => {
    setReservePick({ source: 'deck', level });
  };

  const onPyramidPurchase = (level: SdCardLevel, index: number, def: SdCardDef) => {
    setPurchasePick({ source: 'pyramid', level, index });
    if (you && sdCanPurchaseCard(publicSeatToSdSeat(you), def.id)) {
      send({ type: 'purchase', source: 'pyramid', level, index });
    }
  };

  const activePlayer = view.players.find((p) => p.id === view.currentPlayerId);

  const subtitle = (() => {
    if (isGameOver) return 'เกมจบแล้ว';
    const phaseLabel = SD_PHASE_LABEL[view.phase] ?? view.phase;
    if (view.phase === 'turn') {
      const step =
        view.turnStep === 'optional'
          ? mustReplenishOnly
            ? 'ต้องเติมกระดาน'
            : 'เลือกทำ (ไม่บังคับ)'
          : 'ทำการบังคับ';
      return `${phaseLabel} · ${step}`;
    }
    return phaseLabel;
  })();

  const iWon = Boolean(view.result?.winners.includes(myId));

  const tokenHeld = you ? sdTokenTotal(you.tokens) : 0;
  const discardNeed = Math.max(0, tokenHeld - SD_MAX_TOKENS_IN_HAND);
  const discardPlanned = SD_TOKEN_COLORS.reduce(
    (n, c) => n + Math.max(0, Math.floor(discardDraft[c] ?? 0)),
    0,
  );

  const opponentSeat = opponent ? publicSeatToSdSeat(opponent) : null;
  const stealColors = opponentSeat ? sdStealableColors(opponentSeat) : [];

  const associatePending = view.pending?.kind === 'associate' && view.pending.playerId === myId;
  const associateCardId =
    associatePending && view.pending?.kind === 'associate' ? view.pending.cardId : null;
  const associateTargets =
    you && associateCardId ? sdAssociateTargets(publicSeatToSdSeat(you)) : [];

  void confirmPurchase;

  return (
    <GameShell
      // Outer `.page` padding clears fixed `.status-bar`; keep content pt modest on mobile.
      className="sd-page !pt-2 md:!pt-8"
      style={{
        paddingTop: '2.75rem',
        ...(showHand ? { paddingBottom: PLAYER_HAND_DOCK_RESERVE_PX } : {}),
      }}
    >
      <GamePlayHeader
        title={SPLENDOR_DUEL_TITLE}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            {activePlayer ? (
              <PlayerIdentity
                playerId={activePlayer.id}
                name={activePlayer.name}
                avatarSize={28}
                secondary={awaitingMe ? 'ตาของคุณ' : undefined}
              />
            ) : null}
            <span>
              {SD_TITLE_TH} · {subtitle}
            </span>
          </span>
        }
        trailing={<GameSoundButton sound={motion.sound} mute={motion.mute} />}
        onLeave={onLeave}
        onRestart={onRestart}
      />

      <PlayerStatusRail
        seats={rosterSeats}
        myId={myId}
        ariaLabel="สถานะผู้เล่น Splendor Duel"
        storageKey="splendor-duel.player-status.compact"
      />

      {you ? <ProgressBlock you={you} /> : null}

      <p className="mb-2 text-center text-sm text-[var(--text-muted)]">{view.lastEvent}</p>

      <div className="grid gap-4 lg:grid-cols-[1fr_minmax(0,22rem)]">
        <div className="space-y-4">
          <SdBoard
            board={view.board}
            layout={layout}
            selectedCells={selectedCellSet}
            legalCells={boardLegalSet}
            goldCells={goldCellSet}
            onCellClick={
              awaitingMe &&
              (view.phase === 'choose_take_gem' ||
                mainMode === 'take' ||
                mainMode === 'privilege' ||
                (mainMode === 'reserve' && reservePick))
                ? onCellClick
                : undefined
            }
          />

          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
            <span>ถุง {view.bagCount}</span>
            <span>สิทธิ์คงเหลือ {view.privilegeSupply}</span>
            {you ? (
              <span className="inline-flex items-center gap-1">
                โทเคนของคุณ:
                {SD_TOKEN_COLORS.map((c) =>
                  (you.tokens[c] ?? 0) > 0 ? (
                    <SdToken key={c} color={c} sizeRem={1.25} count={you.tokens[c]} />
                  ) : null,
                )}
              </span>
            ) : null}
          </div>

          {view.phase === 'turn' && awaitingMe ? (
            <div className="card flex flex-wrap justify-center gap-2 p-3">
              {view.turnStep === 'optional' ? (
                <>
                  {!mustReplenishOnly ? (
                    <>
                      <Button
                        size="sm"
                        variant={mainMode === 'take' ? 'primary' : 'secondary'}
                        disabled={!view.canMandatory.takeTokens}
                        onClick={() => {
                          setMainMode((m) => (m === 'take' ? 'none' : 'take'));
                          setSelectedCells([]);
                          setReservePick(null);
                          setPurchasePick(null);
                        }}
                      >
                        หยิบโทเคน
                      </Button>
                      <Button
                        size="sm"
                        variant={mainMode === 'reserve' ? 'primary' : 'secondary'}
                        disabled={!view.canMandatory.reserve}
                        onClick={() => {
                          setMainMode((m) => (m === 'reserve' ? 'none' : 'reserve'));
                          setSelectedCells([]);
                          setPurchasePick(null);
                        }}
                      >
                        จองการ์ด
                      </Button>
                      <Button
                        size="sm"
                        variant={mainMode === 'purchase' ? 'primary' : 'secondary'}
                        disabled={!view.canMandatory.purchase}
                        onClick={() => {
                          setMainMode((m) => (m === 'purchase' ? 'none' : 'purchase'));
                          setSelectedCells([]);
                          setReservePick(null);
                        }}
                      >
                        ซื้อการ์ด
                      </Button>
                    </>
                  ) : null}
                  {you && you.privileges > 0 && !view.privilegesBlockedThisTurn ? (
                    <Button
                      size="sm"
                      variant={mainMode === 'privilege' ? 'primary' : 'secondary'}
                      onClick={() => {
                        setMainMode((m) => (m === 'privilege' ? 'none' : 'privilege'));
                        setSelectedCells([]);
                      }}
                    >
                      ใช้สิทธิพิเศษ ({you.privileges})
                    </Button>
                  ) : null}
                  {view.bagCount > 0 && !view.replenishedThisTurn ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => send({ type: 'replenish' })}
                    >
                      เติมกระดาน
                    </Button>
                  ) : null}
                </>
              ) : null}
              {mainMode === 'take' && selectedCells.length > 0 ? (
                <Button size="sm" disabled={!takeValid} onClick={confirmTake}>
                  ยืนยันหยิบ ({selectedCells.length})
                </Button>
              ) : null}
              {mainMode === 'reserve' && reservePick ? (
                <p className="w-full text-center text-xs text-[var(--text-muted)]">
                  เลือกช่องทองบนกระดาน
                </p>
              ) : null}
              {mainMode === 'purchase' && purchasePick && purchasePreview ? (
                <p className="w-full text-center text-xs">
                  ราคาหลังส่วนลด:{' '}
                  {SD_GEM_COLORS.map((c) =>
                    purchasePreview[c] > 0 ? `${sdGemLabel(c)}×${purchasePreview[c]} ` : null,
                  )}
                  {purchasePreview.pearl > 0 ? `ไข่มุก×${purchasePreview.pearl}` : null}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="space-y-3">
          <SdPyramid
            pyramid={view.pyramid}
            deckCounts={view.deckCounts}
            layout={layout}
            reserveMode={mainMode === 'reserve' && awaitingMe}
            purchaseMode={mainMode === 'purchase' && awaitingMe}
            selectedSlot={
              reservePick?.source === 'pyramid' && reservePick.index != null
                ? { level: reservePick.level, index: reservePick.index }
                : purchasePick?.source === 'pyramid' &&
                    purchasePick.index != null &&
                    purchasePick.level
                  ? { level: purchasePick.level, index: purchasePick.index }
                  : null
            }
            selectedDeckLevel={reservePick?.source === 'deck' ? reservePick.level : undefined}
            onPyramidClick={(level, index, def) => {
              if (mainMode === 'reserve') onPyramidReserve(level, index);
              else if (mainMode === 'purchase') onPyramidPurchase(level, index, def);
            }}
            onDeckClick={(level) => {
              if (mainMode === 'reserve') onDeckReserve(level);
            }}
            affordableCardIds={affordableIds}
          />

          <SdVictoryTile />

          {view.royalsAvailable.length > 0 ? (
            <div className="card p-2">
              <p className="mb-2 text-xs font-semibold">การ์ดราชวงศ์ว่าง</p>
              <div className="flex flex-wrap gap-2 justify-center">
                {view.royalsAvailable.map((def) => (
                  <SdCard key={def.id} def={def} widthRem={(4.5 * layout.royalSize) / 100} />
                ))}
              </div>
            </div>
          ) : null}

          {opponent ? (
            <SdPurchased seat={opponent} title={`การ์ดของ ${opponent.name}`} compact />
          ) : null}
        </div>
      </div>

      {you ? (
        <div className="mt-4">
          <SdPurchased seat={you} title="การ์ดของคุณ" />
        </div>
      ) : null}

      {showHand && you?.reserved ? (
        <PlayerHand
          cards={you.reserved}
          getCardId={(c) => c.id}
          dragMode="none"
          selectedIds={
            purchasePick?.source === 'reserved' && purchasePick.cardId ? [purchasePick.cardId] : []
          }
          onSelectToggle={(id) => {
            if (mainMode !== 'purchase' || !awaitingMe) return;
            setPurchasePick({ source: 'reserved', cardId: id });
            const seat = publicSeatToSdSeat(you);
            if (sdCanPurchaseCard(seat, id)) {
              send({ type: 'purchase', source: 'reserved', cardId: id });
            }
          }}
          aria-label="การ์ดจอง"
          renderCard={({ card, isSelected }) => {
            const seat = publicSeatToSdSeat(you);
            const eff = sdEffectiveCost(card.id, seat);
            const gemCost: Partial<Record<SdGemColor | 'pearl', number>> = { ...eff };
            return (
              <SdCard
                def={card}
                widthRem={4}
                selected={isSelected}
                effectiveCost={gemCost}
                dimmed={mainMode === 'purchase' && !sdCanPurchaseCard(seat, card.id)}
              />
            );
          }}
        />
      ) : null}

      {associatePending && associateCardId ? (
        <GameCardActionModal
          open
          titleId="sd-associate-title"
          title="กำหนด Associate"
          description="เลือกการ์ดที่จะทับ แล้วเลือกสีโบนัสถาวร"
          cardSrc={sdCardImageUrl(associateCardId) || sdPlaceholderCardSrc('A')}
          cardAlt={associateCardId}
          dismissible={false}
          onOpenChange={() => {}}
        >
          <div className="space-y-3">
            <p className="text-sm text-[var(--text-muted)]">การ์ดเป้าหมาย</p>
            <div className="flex flex-wrap gap-2 justify-center">
              {associateTargets.map((t) => (
                <SdCard
                  key={t.cardId}
                  def={sdCardDef(t.cardId)}
                  widthRem={4}
                  selected={associateOverlayId === t.cardId}
                  onClick={() => setAssociateOverlayId(t.cardId)}
                />
              ))}
            </div>
            {associateOverlayId ? (
              <div className="flex flex-wrap gap-2 justify-center">
                {SD_GEM_COLORS.map((color) => (
                  <Button
                    key={color}
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      send({
                        type: 'choose_associate',
                        overlayOnCardId: associateOverlayId,
                        color,
                      })
                    }
                  >
                    {sdGemLabel(color)}
                  </Button>
                ))}
              </div>
            ) : null}
          </div>
        </GameCardActionModal>
      ) : null}

      {view.phase === 'choose_steal' && awaitingMe ? (
        <GameCardActionModal
          open
          titleId="sd-steal-title"
          title="ขโมยโทเคน"
          description="เลือกสีจากคู่ต่อสู้ (ห้ามทอง)"
          cardSrc={sdPlaceholderCardSrc('Steal')}
          cardAlt="steal"
          dismissible={false}
          onOpenChange={() => {}}
        >
          <div className="flex flex-wrap justify-center gap-2">
            {stealColors.map((c) => (
              <Button
                key={c}
                size="sm"
                variant="secondary"
                onClick={() => send({ type: 'choose_steal', color: c })}
              >
                <SdToken color={c} sizeRem={1.5} /> {sdTokenLabel(c)}
              </Button>
            ))}
          </div>
        </GameCardActionModal>
      ) : null}

      {view.phase === 'choose_take_gem' && awaitingMe ? (
        <GameCardActionModal
          open
          titleId="sd-take-gem-title"
          title="หยิบอัญมณี"
          description="แตะช่องบนกระดานที่ไฮไลต์"
          cardSrc={sdPlaceholderCardSrc('Gem')}
          cardAlt="gem"
          dismissible={false}
          onOpenChange={() => {}}
        />
      ) : null}

      {view.phase === 'choose_royal' && awaitingMe ? (
        <GameCardActionModal
          open
          titleId="sd-royal-title"
          title="เลือกการ์ดราชวงศ์"
          description="เลือก 1 ใบ"
          cardSrc={
            sdCardImageUrl(view.royalsAvailable[0]?.id ?? '') || sdPlaceholderCardSrc('Royal')
          }
          cardAlt="royal"
          dismissible={false}
          onOpenChange={() => {}}
        >
          <div className="flex flex-wrap justify-center gap-2">
            {view.royalsAvailable.map((def) => (
              <SdCard
                key={def.id}
                def={def}
                widthRem={5}
                onClick={() => send({ type: 'choose_royal', royalId: def.id })}
              />
            ))}
          </div>
        </GameCardActionModal>
      ) : null}

      {view.phase === 'discard' && awaitingMe && you ? (
        <GameCardActionModal
          open
          titleId="sd-discard-title"
          title="ทิ้งโทเคน"
          description={`ต้องทิ้ง ${discardNeed} อัน (เหลือ 10)`}
          cardSrc={sdPlaceholderCardSrc('Bag')}
          cardAlt="discard"
          dismissible={false}
          onOpenChange={() => {}}
        >
          <div className="space-y-3">
            {SD_TOKEN_COLORS.map((c) => {
              const have = you.tokens[c] ?? 0;
              const draft = discardDraft[c] ?? 0;
              if (have === 0) return null;
              return (
                <div key={c} className="flex items-center justify-between gap-2">
                  <SdToken color={c} sizeRem={1.75} />
                  <span className="text-sm">{sdTokenLabel(c)}</span>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setDiscardDraft((d) => ({
                          ...d,
                          [c]: Math.max(0, (d[c] ?? 0) - 1),
                        }))
                      }
                    >
                      −
                    </Button>
                    <span className="w-6 text-center tabular-nums">{draft}</span>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setDiscardDraft((d) => ({
                          ...d,
                          [c]: Math.min(have, (d[c] ?? 0) + 1),
                        }))
                      }
                    >
                      +
                    </Button>
                  </div>
                </div>
              );
            })}
            <Button
              size="sm"
              className="w-full"
              disabled={discardPlanned !== discardNeed}
              onClick={() => send({ type: 'discard_tokens', tokens: discardDraft })}
            >
              ยืนยันทิ้ง
            </Button>
          </div>
        </GameCardActionModal>
      ) : null}

      {isGameOver && view.result ? (
        <GameOverModal
          titleId="sd-game-over-title"
          gameId="splendor-duel"
          tone={iWon ? 'win' : 'lose'}
          onLeave={onLeave}
          onRestart={onRestart}
        >
          <h2 id="sd-game-over-title" className="font-display text-xl font-extrabold">
            {iWon ? 'คุณชนะ!' : 'เกมจบแล้ว'}
          </h2>
          <p className="mb-2 text-sm text-[var(--text-muted)]">{view.result.reason}</p>
          {view.victoryKind ? (
            <p className="mb-3 text-sm font-medium">{SD_VICTORY_LABEL[view.victoryKind]}</p>
          ) : null}
          <SdVictoryTile className="mb-3" />
          <ol className="m-0 list-none space-y-2 p-0">
            {(view.scores ?? []).map((s, i) => (
              <li
                key={s.playerId}
                className="flex items-center justify-between gap-2 rounded-md border border-[var(--border-1)] px-3 py-2"
              >
                <span>
                  #{i + 1} {s.name}
                  {view.result?.winners.includes(s.playerId) ? ' (ชนะ)' : ''}
                </span>
                <span className="text-sm tabular-nums">
                  {s.prestige} แต้ม · มงกุฎ {s.crowns}
                </span>
              </li>
            ))}
          </ol>
        </GameOverModal>
      ) : null}
    </GameShell>
  );
}
