import { useEffect, useLayoutEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import type { Connect4Action, Connect4PlayerView } from 'shared';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  Notice,
  Standings,
  TurnBanner,
  fly,
  seatAnchor,
  type TurnBannerTone,
} from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { Connect4Board } from './Connect4Board';
import { Connect4Disc } from './components/Connect4Disc';
import { Connect4Seats } from './components/Connect4Seats';
import {
  C4_COLOR_LABEL,
  C4_FLY_MS,
  c4Anchor,
  c4CountDiscs,
  c4DropMs,
  c4LineLabel,
  c4MoveKey,
  type C4MoveAnim,
} from './connect4View';
import './connect-4.css';

const GAME_OVER_TITLE_ID = 'c4-game-over';
/** After the last disc lands, leave the board up so the line of four can be read. */
const WIN_REVEAL_MS = 2600;
const DRAW_REVEAL_MS = 1400;

type Props = {
  gameState: Connect4PlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

export function Connect4Game({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const reduceMotion = useReducedMotion();

  // ── The move on show: carried from the seat (other players only), then dropped ──
  const moveKey = c4MoveKey(view.lastMove);
  const [seenKey, setSeenKey] = useState(moveKey);
  const [anim, setAnim] = useState<C4MoveAnim | null>(null);
  if (moveKey !== seenKey) {
    // Derived during render, so the new disc is never drawn settled for a frame.
    setSeenKey(moveKey);
    setAnim(
      view.lastMove && !reduceMotion
        ? { move: view.lastMove, stage: view.lastMove.playerId === myId ? 'drop' : 'fly' }
        : null,
    );
  }

  const animMove = anim?.move;
  const animStage = anim?.stage;
  const animColor = animMove ? view.playerColors[animMove.playerId] : undefined;
  useLayoutEffect(() => {
    if (!animMove || !animStage) return;
    const toDrop = () =>
      setAnim((current) =>
        current?.move === animMove ? { move: animMove, stage: 'drop' } : current,
      );
    const done = () => setAnim((current) => (current?.move === animMove ? null : current));

    if (animStage === 'drop') {
      // The board reports the landing; this only covers an animation that never ends.
      const timer = window.setTimeout(done, c4DropMs(animMove.row) + 1500);
      return () => window.clearTimeout(timer);
    }
    const flying =
      animColor != null &&
      fly({
        node: (
          <span className="c4-fly">
            <Connect4Disc color={animColor} />
          </span>
        ),
        from: [c4Anchor.stock(animMove.playerId), seatAnchor(animMove.playerId)],
        to: c4Anchor.top(animMove.col),
        size: 'to',
        duration: C4_FLY_MS,
        fade: false,
        pulse: false,
        onLand: toDrop,
      });
    if (!flying) {
      toDrop();
      return;
    }
    // The flight hands over when it lands; this only covers a flight that never finishes.
    const timer = window.setTimeout(toDrop, C4_FLY_MS + 1500);
    return () => window.clearTimeout(timer);
  }, [animMove, animStage, animColor]);

  // ── Game over: line first, modal after ──
  const gameOver = view.phase === 'game_over';
  const winners = view.result?.winners ?? [];
  const isDraw = gameOver && winners.length === 0;
  const iWon = winners.includes(myId);
  const settled = anim == null;
  const [revealGameOver, setRevealGameOver] = useState(false);
  useEffect(() => {
    if (!gameOver) {
      setRevealGameOver(false);
      return;
    }
    if (!settled) return;
    const timer = window.setTimeout(
      () => setRevealGameOver(true),
      isDraw ? DRAW_REVEAL_MS : WIN_REVEAL_MS,
    );
    return () => window.clearTimeout(timer);
  }, [gameOver, settled, isDraw]);

  const isMyTurn = view.canAct && view.phase === 'playing';
  const canAct = isMyTurn && settled;
  useYourTurnToast(canAct, !gameOver);

  const playerOf = (id: string | undefined) => view.players.find((p) => p.id === id);
  const mover = playerOf(animMove?.playerId);
  const current = playerOf(view.currentPlayerId);
  const winner = playerOf(winners[0]);
  /** Subject of a sentence: "คุณ" joins the verb directly, a name needs a space. */
  const subject = (id: string | undefined) =>
    id === myId ? 'คุณ' : `${playerOf(id)?.name ?? 'ผู้เล่น'} `;

  // While a disc is on its way, the table still belongs to whoever let it go.
  const shownActiveId = animMove ? animMove.playerId : gameOver ? null : view.currentPlayerId;
  const discsPlayed = c4CountDiscs(view.board, 'red') + c4CountDiscs(view.board, 'yellow');

  const lineLabel = c4LineLabel(view.winningLine);
  let tone: TurnBannerTone = 'other';
  let turnText: string;
  let hint: string;
  if (animMove) {
    turnText = `${subject(mover?.id)}หยอดคอลัมน์ ${animMove.col + 1}`;
    hint = 'ตัวหมากกำลังตกลงช่อง…';
  } else if (gameOver) {
    tone = 'waiting';
    turnText = isDraw
      ? 'เสมอ — กระดานเต็ม'
      : `${subject(winner?.id)}เรียงครบ 4${lineLabel ? ` ใน${lineLabel}` : ''}!`;
    hint = view.result?.reason ?? 'เกมจบแล้ว';
  } else if (isMyTurn) {
    tone = 'you';
    turnText = 'ตาของคุณ — เลือกคอลัมน์';
    hint = 'แตะคอลัมน์เพื่อหยอดตัวหมาก';
  } else {
    turnText = `ตาของ ${current?.name ?? '…'}`;
    hint = `รอ ${current?.name ?? 'คู่แข่ง'} หยอด`;
  }

  const send = (action: Connect4Action) => sendAction(action);

  // Winner first; a draw keeps seat order.
  const ranked = [...view.players].sort(
    (a, b) => Number(winners.includes(b.id)) - Number(winners.includes(a.id)),
  );

  return (
    <>
      <GameTable
        className="c4-page"
        topBar={
          <GameTopBar
            title="Connect 4"
            meta={gameOver ? `จบเกม · ${discsPlayed} ตา` : `ตาที่ ${discsPlayed + 1}`}
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <Connect4Seats
            players={view.players}
            board={view.board}
            myId={myId}
            activePlayerId={shownActiveId}
            winners={settled ? winners : []}
          />
        }
        notice={
          // A win is shown by the line itself; a notice here would sit on the bottom row.
          isDraw && settled && !revealGameOver ? (
            <Notice>กระดานเต็มแล้ว ไม่มีใครเรียงครบ 4 — เสมอ</Notice>
          ) : undefined
        }
        actions={
          <ActionBar
            className="c4-actions"
            hint={hint}
            tray={
              <span className="c4-mine">
                <span className="c4-mine__disc">
                  <Connect4Disc color={view.myColor} />
                </span>
                คุณเป็นสี{C4_COLOR_LABEL[view.myColor]}
              </span>
            }
            inline
            steady
            ariaLabel="การกระทำในตานี้"
          />
        }
      >
        <div className="c4-fit">
          <Connect4Board
            board={view.board}
            lastMove={view.lastMove}
            anim={anim}
            winningLine={view.winningLine}
            legalColumns={view.legalColumns}
            myColor={view.myColor}
            canAct={canAct}
            onDrop={(col) => send({ type: 'drop', col })}
            onDropEnd={() => setAnim(null)}
          />
        </div>
      </GameTable>

      {gameOver && revealGameOver ? (
        <GameOverModal
          titleId={GAME_OVER_TITLE_ID}
          gameId="connect-4"
          onLeave={onLeave}
          onRestart={onRestart}
          tone={isDraw ? 'default' : iWon ? 'win' : 'lose'}
          panelClassName="c4-game-over-modal"
        >
          <div className="c4-end">
            <h2 id={GAME_OVER_TITLE_ID} className="c4-end__title">
              {isDraw ? 'เสมอ' : iWon ? 'คุณชนะ!' : 'คุณแพ้'}
            </h2>
            {view.result?.reason ? <p className="c4-end__reason">{view.result.reason}</p> : null}
            <Standings
              ariaLabel="ผลการแข่งขัน"
              rows={ranked.map((player) => {
                const won = winners.includes(player.id);
                return {
                  id: player.id,
                  playerId: player.id,
                  name: player.name,
                  rank: isDraw || won ? 1 : 2,
                  isMe: player.id === myId,
                  value: isDraw ? 'เสมอ' : won ? 'ชนะ' : 'แพ้',
                  detail: (
                    <span className="c4-end__detail">
                      <span className="c4-end__disc">
                        <Connect4Disc color={player.color} />
                      </span>
                      สี{C4_COLOR_LABEL[player.color]} · หยอด{' '}
                      {c4CountDiscs(view.board, player.color)} เม็ด
                    </span>
                  ),
                };
              })}
            />
          </div>
        </GameOverModal>
      ) : null}
    </>
  );
}
