import { useEffect, useMemo, useState } from 'react';
import {
  SABOTEUR_TOOL_LABEL_TH,
  cellKey,
  legalPathPlacements,
  type SaboteurAction,
  type SaboteurBoardTile,
  type SaboteurCardInstance,
  type SaboteurPlayerView,
  type SaboteurRotation,
  type SaboteurTool,
} from 'shared';
import { GameOverModal, GamePlayHeader, GameShell } from '../../components/game-shell';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import {
  PLAYER_HAND_DOCK_RESERVE_PX,
  PlayerHand,
  useHandOrder,
  useNewlyDrawnCardIds,
} from '../../components/player-hand';
import { PlayerStatusRail } from '../../components/player-status';
import { Button, Dialog } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import {
  SAB_TITLE,
  saboteurCardAlt,
  saboteurCardImage,
  saboteurDrawBack,
  saboteurGoldBack,
  saboteurRoleLabel,
} from './art';
import { DEFAULT_SABOTEUR_LAYOUT } from './boardLayout';
import { buildSaboteurRosterSeats } from './components/saboteurRosterSeats';
import { useSaboteurMotion } from './useSaboteurMotion';

type Props = {
  gameState: SaboteurPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

export function SaboteurGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const motion = useSaboteurMotion(view, myId);
  const handOrder = useHandOrder();
  const handIds = useMemo(() => view.myHand.map((c) => c.id), [view.myHand]);
  const newlyDrawn = useNewlyDrawnCardIds(handIds);
  const rosterSeats = useMemo(() => buildSaboteurRosterSeats(view), [view]);

  const isGameOver = view.phase === 'game_over';
  const isMyTurn = view.canAct && view.phase === 'playing';
  useYourTurnToast(isMyTurn && !isGameOver, !isGameOver);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rotation, setRotation] = useState<SaboteurRotation>(0);
  const [passMode, setPassMode] = useState(false);
  const [passIds, setPassIds] = useState<string[]>([]);
  const [targetMode, setTargetMode] = useState<{
    type: string;
    cardId: string;
    tools?: SaboteurTool[];
  } | null>(null);

  useEffect(() => {
    setSelectedId(null);
    setPassMode(false);
    setPassIds([]);
    setTargetMode(null);
    setRotation(0);
  }, [view.currentPlayerId, view.phase, view.roundNumber]);

  const selected = useMemo(
    () => (selectedId ? (view.myHand.find((c) => c.id === selectedId) ?? null) : null),
    [selectedId, view.myHand],
  );

  const boardMap = useMemo(() => {
    const m: Record<string, SaboteurBoardTile> = {};
    for (const t of view.board) m[cellKey(t.x, t.y)] = t;
    return m;
  }, [view.board]);

  const legalSlots = useMemo(() => {
    if (!selected || selected.kind !== 'path' || !isMyTurn) return [];
    return legalPathPlacements(boardMap, selected.artId, rotation);
  }, [selected, boardMap, rotation, isMyTurn]);

  const layout = DEFAULT_SABOTEUR_LAYOUT;
  const xs = view.board.map((t) => t.x);
  const ys = view.board.map((t) => t.y);
  for (const s of legalSlots) {
    xs.push(s.x);
    ys.push(s.y);
  }
  const minX = (xs.length ? Math.min(...xs) : 0) - 1;
  const maxX = (xs.length ? Math.max(...xs) : 8) + 1;
  const minY = (ys.length ? Math.min(...ys) : -2) - 1;
  const maxY = (ys.length ? Math.max(...ys) : 2) + 1;

  const send = (action: SaboteurAction) => sendAction(action);

  const onCardClick = (card: SaboteurCardInstance) => {
    if (!isMyTurn && view.phase === 'playing') return;
    if (passMode) {
      const max = view.edition === 'saboteur2' ? 3 : 1;
      setPassIds((prev) => {
        if (prev.includes(card.id)) return prev.filter((id) => id !== card.id);
        return [...prev, card.id].slice(0, max);
      });
      return;
    }
    setSelectedId(card.id === selectedId ? null : card.id);
    setTargetMode(null);
  };

  const playSelectedAction = () => {
    if (!selected || !isMyTurn) return;
    if (selected.kind === 'path') return;
    const t = selected.actionType;
    if (!t) return;
    if (t === 'theft') {
      send({ type: 'play-theft', cardId: selected.id });
      return;
    }
    if (t === 'broken_tool' || t === 'repair' || t === 'dual_repair') {
      setTargetMode({ type: t, cardId: selected.id, tools: selected.tools });
      return;
    }
    if (
      t === 'hands_off' ||
      t === 'trapped' ||
      t === 'freedom' ||
      t === 'inspection' ||
      t === 'change_hats' ||
      t === 'swap_hands'
    ) {
      setTargetMode({ type: t, cardId: selected.id });
      return;
    }
    if (t === 'rockfall') {
      setTargetMode({ type: 'rockfall', cardId: selected.id });
      return;
    }
    if (t === 'map') {
      setTargetMode({ type: 'map', cardId: selected.id });
    }
  };

  return (
    <GameShell className="saboteur-page" style={{ paddingBottom: PLAYER_HAND_DOCK_RESERVE_PX }}>
      <GamePlayHeader
        title={SAB_TITLE}
        subtitle={`รอบ ${view.roundNumber}/${view.totalRounds} · สำรับ ${view.drawCount}`}
        onLeave={onLeave}
        onRestart={onRestart}
        trailing={
          <span className="text-sm text-[var(--text-muted)]">
            {view.myRole ? `คุณคือ ${saboteurRoleLabel(view.myRole)}` : view.lastEvent}
          </span>
        }
      />

      <PlayerStatusRail
        ref={motion.ref}
        seats={rosterSeats}
        myId={myId}
        storageKey="saboteur.rail"
        headerActions={<GameSoundButton sound={motion.sound} mute={motion.mute} />}
        meta={<p className="m-0 text-sm text-[var(--text-muted)]">{view.lastEvent}</p>}
      />

      <div className="card mt-2 overflow-hidden p-2">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={!selected || selected.kind !== 'path'}
            onClick={() => setRotation((r) => (r === 0 ? 180 : 0))}
          >
            หมุน 180° ({rotation}°)
          </Button>
          {selected?.kind === 'path' && isMyTurn && (
            <span className="text-sm text-[var(--text-muted)]">แตะช่องไฮไลต์เพื่อวาง</span>
          )}
          {selected && selected.kind !== 'path' && isMyTurn && (
            <Button type="button" size="sm" onClick={playSelectedAction}>
              เล่นการ์ดนี้
            </Button>
          )}
          {isMyTurn && (
            <Button
              type="button"
              size="sm"
              variant={passMode ? 'primary' : 'secondary'}
              onClick={() => {
                setPassMode((v) => !v);
                setPassIds([]);
                setSelectedId(null);
              }}
            >
              แพ้ / ทิ้งไพ่
            </Button>
          )}
          {passMode && (
            <Button
              type="button"
              size="sm"
              disabled={passIds.length < 1}
              onClick={() => {
                send({ type: 'pass', cardIds: passIds });
                setPassMode(false);
                setPassIds([]);
              }}
            >
              ยืนยันทิ้ง {passIds.length} ใบ
            </Button>
          )}
        </div>

        <div
          data-saboteur-board
          className="relative max-h-[55vh] overflow-auto rounded-md bg-[radial-gradient(ellipse_at_center,#2a241c,#14110e)] p-3"
        >
          <div
            className="relative mx-auto"
            style={{
              width: (maxX - minX + 1) * (layout.cellWidthPx + layout.gapPx),
              height: (maxY - minY + 1) * (layout.cellHeightPx + layout.gapPx),
            }}
          >
            {view.board.map((tile) => {
              const peeked = view.myMapPeeks[cellKey(tile.x, tile.y)];
              const showFace = tile.faceUp || Boolean(peeked);
              const artId = showFace ? tile.artId : 'goal-back';
              const left = (tile.x - minX) * (layout.cellWidthPx + layout.gapPx);
              const top = (tile.y - minY) * (layout.cellHeightPx + layout.gapPx);
              return (
                <button
                  key={tile.cardId}
                  type="button"
                  className="absolute overflow-hidden rounded-sm border border-black/40 bg-[#1c1814] p-0"
                  style={{
                    left,
                    top,
                    width: layout.cellWidthPx,
                    height: layout.cellHeightPx,
                    transform: tile.rotation === 180 ? 'rotate(180deg)' : undefined,
                  }}
                  onClick={() => {
                    if (!targetMode || !isMyTurn) return;
                    if (targetMode.type === 'rockfall' && tile.tileKind === 'path') {
                      send({
                        type: 'play-rockfall',
                        cardId: targetMode.cardId,
                        x: tile.x,
                        y: tile.y,
                      });
                      setTargetMode(null);
                    }
                    if (targetMode.type === 'map' && tile.tileKind === 'goal' && !tile.faceUp) {
                      send({
                        type: 'play-map',
                        cardId: targetMode.cardId,
                        x: tile.x,
                        y: tile.y,
                      });
                      setTargetMode(null);
                    }
                  }}
                >
                  <img
                    src={saboteurCardImage(artId)}
                    alt={saboteurCardAlt(artId)}
                    className="h-full w-full object-cover"
                    draggable={false}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.opacity = '0.25';
                    }}
                  />
                </button>
              );
            })}
            {legalSlots.map((s) => {
              const left = (s.x - minX) * (layout.cellWidthPx + layout.gapPx);
              const top = (s.y - minY) * (layout.cellHeightPx + layout.gapPx);
              return (
                <button
                  key={`slot-${s.x}-${s.y}`}
                  type="button"
                  className="absolute rounded-sm border-2 border-amber-400/80 bg-amber-300/25"
                  style={{
                    left,
                    top,
                    width: layout.cellWidthPx,
                    height: layout.cellHeightPx,
                  }}
                  onClick={() => {
                    if (!selected || selected.kind !== 'path') return;
                    send({
                      type: 'play-path',
                      cardId: selected.id,
                      x: s.x,
                      y: s.y,
                      rotation,
                    });
                    setSelectedId(null);
                  }}
                  aria-label={`วางที่ ${s.x},${s.y}`}
                />
              );
            })}
          </div>
        </div>
        <div className="mt-2 flex items-center gap-3 text-xs text-[var(--text-muted)]">
          <span>สำรับ {view.drawCount}</span>
          <span>ทิ้ง {view.discardCount}</span>
          {view.removedCount > 0 && <span>พัก {view.removedCount}</span>}
          <img
            src={saboteurDrawBack()}
            alt=""
            className="h-8 w-6 rounded object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.visibility = 'hidden';
            }}
          />
        </div>
      </div>

      <PlayerHand
        {...handOrder}
        cards={view.myHand}
        getCardId={(c) => c.id}
        dragMode="reorder"
        dockPeek={false}
        selectedIds={passMode ? passIds : selectedId ? [selectedId] : []}
        onSelectToggle={(id) => {
          const card = view.myHand.find((c) => c.id === id);
          if (card) onCardClick(card);
        }}
        disabledCardIds={isMyTurn || passMode ? [] : view.myHand.map((c) => c.id)}
        getPreview={(c) => ({
          src: saboteurCardImage(c.artId),
          alt: saboteurCardAlt(c.artId),
          caption: c.artId,
        })}
        renderCard={({ card }) => (
          <img
            src={saboteurCardImage(card.artId)}
            alt={saboteurCardAlt(card.artId)}
            className={cn(
              'h-full w-full rounded object-cover',
              selectedId === card.id || passIds.includes(card.id) ? 'ring-2 ring-amber-400' : '',
            )}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = saboteurDrawBack();
            }}
          />
        )}
        drawAnimation={{ newlyDrawnIds: newlyDrawn }}
        aria-label="มือของคุณ"
      />

      {targetMode &&
        [
          'broken_tool',
          'repair',
          'dual_repair',
          'hands_off',
          'trapped',
          'freedom',
          'inspection',
          'change_hats',
          'swap_hands',
        ].includes(targetMode.type) && (
          <Dialog
            open
            onOpenChange={() => setTargetMode(null)}
            aria-labelledby="sab-target-title"
            overlayClassName="room-night-dialog-overlay"
            contentClassName="room-night-dialog max-w-md rounded-card border border-rule bg-paper-2 p-4"
          >
            <h2 id="sab-target-title" className="mb-3 text-lg font-semibold">
              เลือกผู้เล่น
            </h2>
            <div className="flex flex-col gap-2">
              {view.players.map((p) => (
                <Button
                  key={p.id}
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    const tool = targetMode.tools?.[0];
                    if (targetMode.type === 'broken_tool' && tool) {
                      send({
                        type: 'play-broken-tool',
                        cardId: targetMode.cardId,
                        targetId: p.id,
                        tool,
                      });
                    } else if (
                      (targetMode.type === 'repair' || targetMode.type === 'dual_repair') &&
                      targetMode.tools
                    ) {
                      const pick =
                        targetMode.tools.find((t) => p.status.brokenTools.includes(t)) ??
                        targetMode.tools[0]!;
                      send({
                        type: 'play-repair',
                        cardId: targetMode.cardId,
                        targetId: p.id,
                        tool: pick,
                      });
                    } else if (targetMode.type === 'hands_off') {
                      send({ type: 'play-hands-off', cardId: targetMode.cardId, targetId: p.id });
                    } else if (targetMode.type === 'trapped') {
                      send({ type: 'play-trapped', cardId: targetMode.cardId, targetId: p.id });
                    } else if (targetMode.type === 'freedom') {
                      send({ type: 'play-freedom', cardId: targetMode.cardId, targetId: p.id });
                    } else if (targetMode.type === 'inspection') {
                      send({ type: 'play-inspection', cardId: targetMode.cardId, targetId: p.id });
                    } else if (targetMode.type === 'change_hats') {
                      send({ type: 'play-change-hats', cardId: targetMode.cardId, targetId: p.id });
                    } else if (targetMode.type === 'swap_hands') {
                      send({ type: 'play-swap-hands', cardId: targetMode.cardId, targetId: p.id });
                    }
                    setTargetMode(null);
                    setSelectedId(null);
                  }}
                >
                  {p.name}
                </Button>
              ))}
            </div>
            {targetMode.tools && targetMode.tools.length > 1 && (
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                เครื่องมือบนการ์ด:{' '}
                {targetMode.tools.map((t) => SABOTEUR_TOOL_LABEL_TH[t]).join(' / ')}
              </p>
            )}
          </Dialog>
        )}

      {view.privatePeek && (
        <Dialog
          open
          onOpenChange={() => send({ type: 'ack-peek' })}
          aria-labelledby="sab-peek-title"
          overlayClassName="room-night-dialog-overlay"
          contentClassName="room-night-dialog max-w-sm rounded-card border border-rule bg-paper-2 p-4 text-center"
        >
          <h2 id="sab-peek-title" className="mb-2 text-lg font-semibold">
            {view.privatePeek.kind === 'map' ? 'แผนที่ — โกล' : 'ส่องบทบาท'}
          </h2>
          {view.privatePeek.kind === 'map' && (
            <img
              src={saboteurCardImage(
                view.privatePeek.goalType === 'gold' ? 'card-012' : 'card-006',
              )}
              alt=""
              className="mx-auto mb-3 h-40 rounded object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.opacity = '0.3';
              }}
            />
          )}
          {view.privatePeek.kind === 'inspection' && (
            <p className="mb-3 text-base">{saboteurRoleLabel(view.privatePeek.role)}</p>
          )}
          <Button type="button" onClick={() => send({ type: 'ack-peek' })}>
            ปิด
          </Button>
        </Dialog>
      )}

      {view.phase === 'gold_draft' && view.goldDraftCurrentId === myId && (
        <Dialog
          open
          onOpenChange={() => {}}
          dismissible={false}
          aria-labelledby="sab-gold-title"
          overlayClassName="room-night-dialog-overlay"
          contentClassName="room-night-dialog max-w-md rounded-card border border-rule bg-paper-2 p-4"
        >
          <h2 id="sab-gold-title" className="mb-3 text-center text-lg font-semibold">
            เลือกไพ่ทอง
          </h2>
          <div className="flex flex-wrap justify-center gap-2">
            {view.goldDraftCards.map((c) => (
              <button
                key={c.id}
                type="button"
                className="h-28 w-20 overflow-hidden rounded border"
                onClick={() => send({ type: 'pick-gold', cardId: c.id })}
              >
                <img
                  src={saboteurCardImage(c.artId)}
                  alt={`ทอง ${c.goldValue ?? ''} ก้อน`}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = saboteurGoldBack();
                  }}
                />
              </button>
            ))}
          </div>
        </Dialog>
      )}

      {view.phase === 'theft_resolve' && view.theftCurrentId === myId && (
        <Dialog
          open
          onOpenChange={() => {}}
          dismissible={false}
          aria-labelledby="sab-theft-title"
          overlayClassName="room-night-dialog-overlay"
          contentClassName="room-night-dialog max-w-md rounded-card border border-rule bg-paper-2 p-4"
        >
          <h2 id="sab-theft-title" className="mb-3 text-lg font-semibold">
            ขโมย 1 ทอง จากใคร?
          </h2>
          <div className="flex flex-col gap-2">
            {view.players
              .filter((p) => p.id !== myId && p.hasGold)
              .map((p) => (
                <Button
                  key={p.id}
                  type="button"
                  onClick={() => send({ type: 'theft-steal', targetId: p.id })}
                >
                  {p.name}
                </Button>
              ))}
            {view.players.filter((p) => p.id !== myId && p.hasGold).length === 0 && (
              <p className="text-sm text-[var(--text-muted)]">
                ไม่มีใครมีทอง — รอรอบถัดไปอัตโนมัติ
              </p>
            )}
          </div>
        </Dialog>
      )}

      {view.phase === 'round_end' && (
        <Dialog
          open
          onOpenChange={() => {}}
          dismissible={false}
          aria-labelledby="sab-round-title"
          overlayClassName="room-night-dialog-overlay"
          contentClassName="room-night-dialog max-w-lg rounded-card border border-rule bg-paper-2 p-4"
        >
          <h2 id="sab-round-title" className="mb-2 text-center text-lg font-semibold">
            จบรอบ {view.roundNumber}
          </h2>
          <p className="mb-3 text-center">{view.roundSummaries.at(-1)?.winnersLabel}</p>
          <ul className="mb-4 space-y-1 text-sm">
            {Object.entries(view.roundSummaries.at(-1)?.roles ?? {}).map(([id, role]) => {
              const name = view.players.find((p) => p.id === id)?.name ?? id;
              const gained = view.roundSummaries.at(-1)?.goldGained[id] ?? 0;
              return (
                <li key={id}>
                  {name}: {saboteurRoleLabel(role)} · +{gained} ทอง
                </li>
              );
            })}
          </ul>
          {view.roundAcks.includes(myId) ? (
            <p className="text-center text-sm text-[var(--text-muted)]">รอผู้เล่นอื่น…</p>
          ) : (
            <Button type="button" className="w-full" onClick={() => send({ type: 'ack-round' })}>
              รอบถัดไป
            </Button>
          )}
        </Dialog>
      )}

      {isGameOver && (
        <GameOverModal
          titleId="sab-game-over"
          onLeave={onLeave}
          onRestart={onRestart}
          gameId="saboteur"
        >
          <h2 id="sab-game-over" className="mb-2 text-center text-lg font-semibold">
            จบเกม
          </h2>
          <div className="space-y-2 text-sm">
            <p className="text-center font-medium">{view.result?.reason}</p>
            <ul className="space-y-1">
              {view.players.map((p) => (
                <li key={p.id}>
                  {p.name}: {p.role ? saboteurRoleLabel(p.role) : '???'} · {p.goldNuggets ?? '—'}{' '}
                  ทอง
                </li>
              ))}
            </ul>
          </div>
        </GameOverModal>
      )}
    </GameShell>
  );
}
