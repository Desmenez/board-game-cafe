import { useMemo, useState } from 'react';
import {
  DIGGING_FOR_DINOS_TITLE,
  dfdCompareCompletedVpLists,
  type DiggingForDinosAction,
  type DiggingForDinosPlayerView,
} from 'shared';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import { GameOverModal, GamePlayHeader, GameShell } from '../../components/game-shell';
import { PlayerIdentity } from '../../components/player-avatar';
import { PlayerStatusRail } from '../../components/player-status';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import {
  DFD_PHASE_LABEL,
  DFD_TITLE_TH,
  dfdBackUrl,
  dfdDigitUrl,
  dfdImgOnError,
  dfdSpeciesLabel,
  dfdTileUrl,
  dfdTokenUrl,
} from './art';
import { DEFAULT_DIGGING_FOR_DINOS_LAYOUT } from './boardLayout';
import { DfdMuseum } from './components/DfdMuseum';
import { buildDfdRosterSeats } from './components/dfdRosterSeats';
import { useDiggingForDinosMotion } from './useDiggingForDinosMotion';

type Props = {
  gameState: DiggingForDinosPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

function EraCount({ era, count }: { era: 1 | 2 | 3; count: number }) {
  const digits = String(count).split('');
  return (
    <div className="flex flex-col items-center gap-1">
      <img
        src={dfdBackUrl(era)}
        alt={`กองยุค ${era}`}
        className="h-14 w-auto rounded shadow-sm"
        onError={dfdImgOnError}
        draggable={false}
      />
      <div className="flex items-center gap-0.5">
        {digits.map((d, i) => (
          <img
            key={`${d}-${i}`}
            src={dfdDigitUrl(Number(d))}
            alt={d}
            className="h-5 w-auto"
            onError={dfdImgOnError}
          />
        ))}
      </div>
      <span className="text-[0.65rem] text-[var(--text-muted)]">ยุค {era}</span>
    </div>
  );
}

export function DiggingForDinosGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const layout = DEFAULT_DIGGING_FOR_DINOS_LAYOUT;
  const isGameOver = view.phase === 'game_over';
  const awaitingMe = view.canAct && !isGameOver;
  useYourTurnToast(awaitingMe, !isGameOver);

  const rosterSeats = useMemo(() => buildDfdRosterSeats(view, myId), [view, myId]);
  const motion = useDiggingForDinosMotion(view);
  const [selectedPaleoId, setSelectedPaleoId] = useState<string | null>(null);

  const send = (action: DiggingForDinosAction) => sendAction(action);

  const mySeat = view.seats.find((s) => s.id === myId);
  const activeSeat = view.seats.find(
    (s) =>
      s.id ===
      (view.phase === 'setup_place'
        ? view.setupPlayerId
        : view.phase === 'optional_flip'
          ? view.optionalFlipPlayerId
          : view.currentPlayerId),
  );

  const selectedLegalMoves = selectedPaleoId ? view.legalMoves[selectedPaleoId] : undefined;
  const legalDestSet = useMemo(() => {
    const set = new Set<string>();
    if (!selectedLegalMoves) return set;
    for (const c of selectedLegalMoves) {
      set.add(`${c.row},${c.col}`);
    }
    return set;
  }, [selectedLegalMoves]);

  const legalPlaceSet = useMemo(() => {
    const set = new Set<string>();
    for (const c of view.legalPlaceCells) set.add(`${c.row},${c.col}`);
    return set;
  }, [view.legalPlaceCells]);

  const myPaleos = view.paleontologists.filter((p) => p.playerId === myId);

  const onCellClick = (row: number, col: number) => {
    if (!awaitingMe) return;
    if (view.phase === 'setup_place') {
      if (!legalPlaceSet.has(`${row},${col}`)) return;
      send({ type: 'place_paleontologist', row, col });
      return;
    }
    if (view.phase !== 'turn_move') return;

    const myPaleoHere = myPaleos.find((p) => p.row === row && p.col === col);
    if (myPaleoHere && view.legalMoves[myPaleoHere.id]) {
      setSelectedPaleoId((cur) => (cur === myPaleoHere.id ? null : myPaleoHere.id));
      return;
    }
    if (selectedPaleoId && legalDestSet.has(`${row},${col}`)) {
      send({ type: 'move', paleontologistId: selectedPaleoId, row, col });
      setSelectedPaleoId(null);
    }
  };

  const subtitle = isGameOver
    ? 'เกมจบแล้ว'
    : `${DFD_PHASE_LABEL[view.phase] ?? view.phase}${view.finalRound ? ' · รอบสุดท้าย' : ''}`;

  const iWon = Boolean(view.result?.winners.includes(myId));

  return (
    <GameShell className="dfd-page">
      <GamePlayHeader
        title={DIGGING_FOR_DINOS_TITLE}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            {activeSeat ? (
              <PlayerIdentity
                playerId={activeSeat.id}
                name={activeSeat.name}
                avatarSize={28}
                secondary={awaitingMe ? 'ตาของคุณ' : undefined}
              />
            ) : null}
            <span>
              {DFD_TITLE_TH} · {subtitle}
            </span>
          </span>
        }
        trailing={
          <span className="inline-flex items-center gap-2">
            <GameSoundButton sound={motion.sound} mute={motion.mute} />
            <p className="max-w-xs text-xs opacity-70 line-clamp-2">{view.lastEvent}</p>
          </span>
        }
        onLeave={onLeave}
        onRestart={onRestart}
      />

      <PlayerStatusRail
        myId={myId}
        ariaLabel="สถานะผู้เล่น Digging for Dinos"
        seats={rosterSeats}
        storageKey="digging-for-dinos.player-status.compact"
      />

      {view.finalRound && !isGameOver ? (
        <div className="mb-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">
          รอบสุดท้าย
          {view.finalTrigger === 'fourth_dino' ? ' — มีผู้เล่นครบ 4 ไดโนเสาร์' : ' — กองยุค 3 หมด'}·
          เล่นให้ครบรอบแล้วเก็บฟอสซิลใต้ตัว
        </div>
      ) : null}

      {view.phase === 'setup_place' && awaitingMe ? (
        <div className="mb-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm">
          วางนักขุดหน้า{' '}
          <strong>{view.setupFace === 'orthogonal' ? 'แนวฉาก (+)' : 'แนวทแยง (×)'}</strong>{' '}
          บนช่องว่างใดก็ได้
        </div>
      ) : null}

      {view.phase === 'optional_flip' && view.optionalFlipPlayerId === myId ? (
        <div className="mb-3 rounded-md border border-[var(--accent)]/40 bg-[var(--bg-elevated)] p-3">
          <p className="mb-2 text-sm font-medium">
            ประกอบไดโนเสาร์เล็กครบแล้ว — พลิกนักขุดคนใดคนหนึ่ง หรือข้าม
          </p>
          <div className="flex flex-wrap gap-2">
            {myPaleos.map((p, i) => (
              <Button
                key={p.id}
                type="button"
                size="sm"
                onClick={() => send({ type: 'optional_flip', paleontologistId: p.id })}
              >
                <img
                  src={dfdTokenUrl(p.color, p.face)}
                  alt=""
                  className="mr-1 inline h-5 w-5 object-contain"
                  onError={dfdImgOnError}
                  aria-hidden
                />
                พลิกตัวที่ {i + 1} ({p.face === 'orthogonal' ? '+' : '×'} →{' '}
                {p.face === 'orthogonal' ? '×' : '+'})
              </Button>
            ))}
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => send({ type: 'optional_flip_skip' })}
            >
              ข้าม
            </Button>
          </div>
        </div>
      ) : null}

      {view.stuckFallback && awaitingMe ? (
        <div className="mb-2 rounded-md border border-orange-500/40 bg-orange-500/10 px-3 py-2 text-sm">
          ติดตัน — ย้ายนักขุดไปช่องว่างใดก็ได้บนกระดาน
        </div>
      ) : null}

      <div className="grid w-full gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section className="card space-y-3 p-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex gap-3">
              <EraCount era={1} count={view.eraCounts[1]} />
              <EraCount era={2} count={view.eraCounts[2]} />
              <EraCount era={3} count={view.eraCounts[3]} />
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              ไซต์ขุด {view.boardSize}×{view.boardSize}
            </p>
          </div>

          <div
            className="mx-auto grid w-full max-w-xl"
            style={{
              gridTemplateColumns: `repeat(${view.boardSize}, minmax(0, 1fr))`,
              gap: `${layout.cellGap}px`,
              padding: `${layout.gridPadding}%`,
            }}
            role="grid"
            aria-label="ไซต์ขุดฟอสซิล"
          >
            {view.board.map((rowTiles, row) =>
              rowTiles.map((tile, col) => {
                const key = `${row},${col}`;
                const paleo = view.paleontologists.find((p) => p.row === row && p.col === col);
                const isLegalMove = legalDestSet.has(key);
                const isLegalPlace = legalPlaceSet.has(key);
                const highlight =
                  (view.phase === 'turn_move' && awaitingMe && isLegalMove) ||
                  (view.phase === 'setup_place' && awaitingMe && isLegalPlace);
                const selectedHere = paleo && paleo.id === selectedPaleoId;

                return (
                  <button
                    key={key}
                    type="button"
                    role="gridcell"
                    disabled={!awaitingMe || (!highlight && !(paleo && paleo.playerId === myId))}
                    onClick={() => onCellClick(row, col)}
                    className={cn(
                      'relative aspect-square overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] transition',
                      !tile && 'opacity-40',
                      highlight &&
                        'ring-2 ring-[var(--accent)] ring-offset-1 ring-offset-[var(--bg-page)]',
                      selectedHere && 'ring-2 ring-amber-400',
                      awaitingMe && (highlight || (paleo && paleo.playerId === myId))
                        ? 'cursor-pointer hover:scale-[1.02]'
                        : 'cursor-default',
                    )}
                  >
                    {tile ? (
                      <img
                        src={dfdTileUrl(tile.artKey)}
                        alt={dfdSpeciesLabel(tile.species)}
                        className="absolute inset-0 h-full w-full object-cover"
                        onError={dfdImgOnError}
                        draggable={false}
                      />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center text-[0.65rem] text-[var(--text-muted)]">
                        ว่าง
                      </span>
                    )}
                    {paleo ? (
                      <img
                        src={dfdTokenUrl(paleo.color, paleo.face)}
                        alt={`${paleo.color} ${paleo.face}`}
                        className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 object-contain drop-shadow"
                        style={{ width: `${layout.tokenSize}%`, height: `${layout.tokenSize}%` }}
                        onError={dfdImgOnError}
                        draggable={false}
                      />
                    ) : null}
                  </button>
                );
              }),
            )}
          </div>

          {view.phase === 'turn_move' && awaitingMe ? (
            <p className="text-center text-xs text-[var(--text-muted)]">
              {selectedPaleoId
                ? 'คลิกช่องปลายทางที่ไฮไลต์ (หรือคลิกนักขุดอีกครั้งเพื่อยกเลิก)'
                : 'คลิกนักขุดของคุณเพื่อดูช่องที่เดินได้'}
            </p>
          ) : null}
        </section>

        <aside className="card space-y-4 p-4 text-sm">
          {mySeat ? (
            <DfdMuseum
              museum={mySeat.museum}
              title="พิพิธภัณฑ์ของคุณ"
              score={mySeat.liveScore}
              completedCount={mySeat.completedCount}
            />
          ) : null}
          {view.seats
            .filter((s) => s.id !== myId)
            .map((seat) => (
              <DfdMuseum
                key={seat.id}
                museum={seat.museum}
                title={seat.name}
                score={seat.liveScore}
                completedCount={seat.completedCount}
                compact
              />
            ))}
        </aside>
      </div>

      {isGameOver && view.result && view.scores ? (
        <GameOverModal
          titleId="dfd-game-over"
          gameId="digging-for-dinos"
          onLeave={onLeave}
          onRestart={onRestart}
        >
          <div className="space-y-3 text-sm">
            <h2 id="dfd-game-over" className="font-display text-xl font-bold">
              {iWon ? 'คุณชนะ!' : 'เกมจบแล้ว'}
            </h2>
            <ol className="space-y-2">
              {[...view.scores]
                .sort(
                  (a, b) =>
                    b.total - a.total ||
                    // Same sign as dfdRankWinners: negative when a ranks higher.
                    dfdCompareCompletedVpLists(a.completedVpList, b.completedVpList),
                )
                .map((score, i) => (
                  <li
                    key={score.playerId}
                    className={cn(
                      'flex flex-wrap items-baseline justify-between gap-2 rounded-md border border-[var(--border-subtle)] px-3 py-2',
                      view.result?.winners.includes(score.playerId) && 'ring-1 ring-amber-400/50',
                    )}
                  >
                    <span>
                      #{i + 1} {score.name}
                      {score.playerId === myId ? ' (คุณ)' : ''}
                    </span>
                    <span className="tabular-nums font-semibold">
                      {score.total} แต้ม · ครบ {score.completedCount}
                    </span>
                  </li>
                ))}
            </ol>
          </div>
        </GameOverModal>
      ) : null}
    </GameShell>
  );
}
