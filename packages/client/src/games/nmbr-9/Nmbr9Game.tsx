import { useMemo, useState } from 'react';
import {
  cellsForPlacement,
  validateNmbr9Placement,
  type Nmbr9Action,
  type Nmbr9Number,
  type Nmbr9PlayerView,
  type Nmbr9Rotation,
} from 'shared';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  Notice,
  SeatList,
  TurnBanner,
  type TurnBannerTone,
} from '../../components/game-kit';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import { nmbr9BackCardUrl, nmbr9CardUrl } from './art';
import { Nmbr9Board } from './Nmbr9Board';
import { Nmbr9GameOverModal } from './Nmbr9GameOverModal';
import './nmbr-9.css';

type Props = {
  gameState: Nmbr9PlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

const ROTATIONS: Nmbr9Rotation[] = [0, 90, 180, 270];

function nextRotation(r: Nmbr9Rotation): Nmbr9Rotation {
  return ROTATIONS[(ROTATIONS.indexOf(r) + 1) % ROTATIONS.length]!;
}

function recenterAfterRotate(
  number: Nmbr9Number,
  from: Nmbr9Rotation,
  to: Nmbr9Rotation,
  x: number,
  y: number,
): { x: number; y: number } {
  const before = cellsForPlacement(number, from, x, y);
  if (before.length === 0) return { x, y };
  const cx = before.reduce((s, c) => s + c.x, 0) / before.length;
  const cy = before.reduce((s, c) => s + c.y, 0) / before.length;
  const afterOriginCells = cellsForPlacement(number, to, 0, 0);
  if (afterOriginCells.length === 0) return { x, y };
  const ocx = afterOriginCells.reduce((s, c) => s + c.x, 0) / afterOriginCells.length;
  const ocy = afterOriginCells.reduce((s, c) => s + c.y, 0) / afterOriginCells.length;
  return {
    x: Math.round(cx - ocx),
    y: Math.round(cy - ocy),
  };
}

export function Nmbr9Game({ gameState: view, myId, sendAction, onLeave, onRestart }: Props) {
  const gameOver = view.phase === 'game_over';
  const me = view.players.find((p) => p.id === myId);
  const canAct = view.canAct && !gameOver;
  const current = view.currentNumber;

  useYourTurnToast(canAct, !gameOver);

  const stepKey = `${view.round}:${view.currentNumber}:${canAct ? 'act' : 'wait'}`;
  const [draftKey, setDraftKey] = useState(stepKey);
  const [rotation, setRotation] = useState<Nmbr9Rotation>(0);
  const [gx, setGx] = useState(0);
  const [gy, setGy] = useState(0);
  const [level, setLevel] = useState(0);
  const [focusLevel, setFocusLevel] = useState<number | null>(null);
  const [viewingId, setViewingId] = useState<string>(myId);
  const [error, setError] = useState<string | null>(null);

  if (draftKey !== stepKey) {
    setDraftKey(stepKey);
    setRotation(0);
    setGx(0);
    setGy(0);
    setLevel(0);
    setError(null);
    if (canAct) setViewingId(myId);
  }

  const viewing = view.players.find((p) => p.id === viewingId) ?? me;
  const boardTiles = viewing?.tiles ?? [];
  const editingOwnBoard = canAct && viewingId === myId;

  const maxLevelOnBoard = boardTiles.reduce((m, t) => Math.max(m, t.level), -1);
  const levelChoices = Array.from({ length: Math.max(0, maxLevelOnBoard) + 2 }, (_, i) => i);

  const levelHasSupport = (l: number) => {
    if (l <= 0) return true;
    const below = boardTiles.filter((t) => t.level === l - 1);
    return new Set(below.map((t) => t.id)).size >= 2;
  };

  if (editingOwnBoard && !levelHasSupport(level)) {
    setLevel(0);
  }

  const placement = useMemo(() => {
    if (current == null || !editingOwnBoard) return null;
    const myTiles = me?.tiles ?? [];
    return validateNmbr9Placement(myTiles, current, rotation, gx, gy, level);
  }, [current, editingOwnBoard, me?.tiles, rotation, gx, gy, level]);

  const ghost =
    editingOwnBoard && current != null
      ? {
          number: current,
          rotation,
          x: gx,
          y: gy,
          level,
          valid: placement?.ok === true,
        }
      : null;

  const waitingCount = view.players.filter((p) => !p.hasPlaced).length;

  let tone: TurnBannerTone = 'waiting';
  let turnText: string;
  if (gameOver) {
    turnText = 'เกมจบแล้ว';
  } else if (canAct) {
    tone = 'you';
    turnText = `วางเลข ${current} — หมุนแล้วกดยืนยัน`;
  } else {
    turnText =
      waitingCount <= 1 ? 'รอผู้เล่นคนสุดท้ายวางแผ่น' : `รอผู้เล่นอื่นวางแผ่น (${waitingCount} คน)`;
  }

  const rotate = () => {
    if (!editingOwnBoard || current == null) return;
    const next = nextRotation(rotation);
    const pos = recenterAfterRotate(current, rotation, next, gx, gy);
    setRotation(next);
    setGx(pos.x);
    setGy(pos.y);
  };

  const confirm = () => {
    if (!canAct || current == null || !placement || !placement.ok) {
      setError(placement && !placement.ok ? placement.messageTh : 'วางแผ่นนี้ไม่ได้');
      return;
    }
    const action: Nmbr9Action = {
      type: 'place_tile',
      rotation,
      x: gx,
      y: gy,
      level,
    };
    setError(null);
    sendAction(action);
  };

  const hint = !canAct
    ? me?.hasPlaced
      ? 'วางแล้ว — รอคนอื่น'
      : 'รอคิว'
    : placement && !placement.ok
      ? placement.messageTh
      : 'ลากหรือแตะช่อง · หมุน · เลือกชั้น · ยืนยัน';

  return (
    <>
      <GameTable
        className="n9-page"
        sideLabel="การ์ด"
        topBar={
          <GameTopBar
            title="NMBR 9"
            meta={`รอบ ${view.round}/${view.maxRounds} · เหลือ ${view.deckRemaining} ใบ`}
            turn={
              <TurnBanner tone={tone} endsAtMs={view.placeEndsAtMs ?? undefined}>
                {turnText}
              </TurnBanner>
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <SeatList
            myId={myId}
            seats={view.players.map((p) => ({
              id: p.id,
              name: p.name,
              active: viewingId === p.id,
              status: gameOver
                ? `${p.score} แต้ม`
                : p.hasPlaced
                  ? 'วางแล้ว'
                  : canAct && p.id === myId
                    ? 'กำลังวาง'
                    : 'ยังไม่วาง',
              trailing: <span className="n9-score">{p.score}</span>,
              onClick: () => setViewingId(p.id),
            }))}
          />
        }
        notice={error ? <Notice tone="error">{error}</Notice> : undefined}
        side={
          <div className="n9-side">
            <div className="n9-card-stage">
              {current != null ? (
                <img
                  className="n9-card-stage__face"
                  src={nmbr9CardUrl(current)}
                  alt={`การ์ด ${current}`}
                />
              ) : null}
              <div className="n9-card-stage__pile" aria-hidden>
                <img src={nmbr9BackCardUrl()} alt="" />
                <span>{view.deckRemaining}</span>
              </div>
            </div>
            <p className="n9-side__score">
              คะแนนของคุณ <strong>{me?.score ?? 0}</strong>
            </p>
            <div className="n9-level-filter" role="group" aria-label="กรองชั้น">
              <button
                type="button"
                className={cn('n9-chip', focusLevel == null && 'n9-chip--on')}
                onClick={() => setFocusLevel(null)}
              >
                ทุกชั้น
              </button>
              {levelChoices
                .filter((l) => l <= Math.max(0, maxLevelOnBoard))
                .map((l) => (
                  <button
                    key={l}
                    type="button"
                    className={cn('n9-chip', focusLevel === l && 'n9-chip--on')}
                    onClick={() => setFocusLevel(l)}
                  >
                    L{l}
                  </button>
                ))}
            </div>
            {view.players.length > 1 ? (
              <div className="n9-thumbs" aria-label="กระดานผู้เล่น">
                {view.players.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={cn('n9-thumb', viewingId === p.id && 'n9-thumb--on')}
                    onClick={() => setViewingId(p.id)}
                  >
                    <span className="n9-thumb__name">{p.id === myId ? 'ฉัน' : p.name}</span>
                    <span className="n9-thumb__meta">
                      {p.score} · {p.tiles.length} แผ่น
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        }
        actions={
          <ActionBar hint={hint} steady>
            {editingOwnBoard ? (
              <>
                <Button variant="secondary" size="lg" onClick={rotate}>
                  หมุน ↻
                </Button>
                <Button size="lg" disabled={!placement?.ok} onClick={confirm}>
                  ยืนยัน
                </Button>
              </>
            ) : null}
          </ActionBar>
        }
      >
        <div className="n9-table">
          <div className="n9-table__hud">
            {current != null ? (
              <div className="n9-table__card-compact">
                <img src={nmbr9CardUrl(current)} alt={`การ์ด ${current}`} />
                <div className="n9-table__card-meta">
                  <span className="n9-table__card-num">{current}</span>
                  <span>เหลือ {view.deckRemaining}</span>
                  <span>{me?.score ?? 0} แต้ม</span>
                </div>
              </div>
            ) : null}
            {editingOwnBoard ? (
              <div className="n9-level-picks" role="group" aria-label="เลือกชั้น">
                {levelChoices.map((l) => {
                  const supported = levelHasSupport(l);
                  return (
                    <button
                      key={l}
                      type="button"
                      className={cn('n9-chip', level === l && 'n9-chip--on')}
                      disabled={!supported}
                      aria-disabled={!supported}
                      title={
                        supported
                          ? undefined
                          : 'ยังไม่มีฐานรองรับ (ต้องทับอย่างน้อย 2 แผ่นในชั้นล่าง)'
                      }
                      onClick={() => {
                        if (supported) setLevel(l);
                      }}
                    >
                      ชั้น {l}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
          <div className="n9-table__board-wrap">
            <p className="n9-table__viewer">
              กระดานของ {viewing?.id === myId ? 'คุณ' : (viewing?.name ?? '—')}
              {editingOwnBoard ? ' · กำลังวาง' : ''}
            </p>
            <Nmbr9Board
              tiles={boardTiles}
              ghost={ghost}
              interactive={editingOwnBoard}
              focusLevel={focusLevel}
              onMoveGhost={(x, y) => {
                setGx(x);
                setGy(y);
                setError(null);
              }}
            />
          </div>
        </div>
      </GameTable>

      {gameOver ? (
        <Nmbr9GameOverModal gameState={view} myId={myId} onLeave={onLeave} onRestart={onRestart} />
      ) : null}
    </>
  );
}
