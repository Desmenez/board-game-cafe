import { useEffect, useState, type ReactNode } from 'react';
import {
  rankHeyThatsMyFishPlayers,
  type HeyThatsMyFishAction,
  type HeyThatsMyFishPlayerView,
} from 'shared';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  Notice,
  Standings,
  TurnBanner,
  type StandingsRow,
  type TurnBannerTone,
  TurnSteps,
} from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { imageMap } from '../../imageMap';
import { HTMF_COLOR_LABEL, htmfPenguinSrc } from './art';
import { DEFAULT_HEY_THATS_MY_FISH_LAYOUT } from './boardLayout';
import {
  HeyThatsMyFishBoard,
  type HeyThatsMyFishBoardPenguin,
} from './components/HeyThatsMyFishBoard';
import { HtmfSeats, type HtmfSeatInfo } from './components/HtmfSeats';
import { useHtmfMotion } from './useHtmfMotion';
import './hey-thats-my-fish.css';

type Props = {
  gameState: HeyThatsMyFishPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

const GAME_OVER_TITLE_ID = 'htmf-game-over';
const STRANDED_NOTICE_MS = 7000;

export function HeyThatsMyFishGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const gameOver = view.phase === 'game_over';
  const placing = view.phase === 'placement';
  const isMyTurn = view.canAct && view.activePlayerId === myId;
  useYourTurnToast(isMyTurn, !gameOver);

  const motion = useHtmfMotion(view);
  const send = (action: HeyThatsMyFishAction) => sendAction(action);

  const me = view.players.find((player) => player.id === myId);
  const activePlayer = view.players.find((player) => player.id === view.activePlayerId);
  const activeName = activePlayer?.name ?? 'ผู้เล่น';
  const iceLeft = view.hexes.reduce((total, hex) => total + (hex.fish > 0 ? 1 : 0), 0);

  // ── Which penguin is picked up ──
  // A pick belongs to one turn: the ice count changes with every move.
  const movable = Object.keys(view.legalMoves).sort();
  const [pick, setPick] = useState<{ turn: number; penguinId: string | null } | null>(null);
  const myPick = pick && pick.turn === iceLeft ? pick : null;
  const moving = view.phase === 'move' && isMyTurn;
  const selectedPenguinId = !moving
    ? null
    : myPick
      ? myPick.penguinId && view.legalMoves[myPick.penguinId]?.length
        ? myPick.penguinId
        : null
      : movable.length === 1
        ? movable[0]!
        : null;
  const selectedPenguin = view.penguins.find((penguin) => penguin.id === selectedPenguinId) ?? null;
  const choose = (penguinId: string | null) => setPick({ turn: iceLeft, penguinId });

  const legalHexIds = !isMyTurn
    ? []
    : placing
      ? view.legalPlaceHexIds
      : selectedPenguinId
        ? (view.legalMoves[selectedPenguinId] ?? [])
        : [];

  const onHexClick = (hexId: number) => {
    if (!isMyTurn) return;
    if (placing) {
      if (view.legalPlaceHexIds.includes(hexId)) send({ type: 'place-penguin', hexId });
      return;
    }
    const mine = view.penguins.find(
      (penguin) => penguin.hexId === hexId && penguin.playerId === myId,
    );
    if (mine && view.legalMoves[mine.id]) {
      choose(selectedPenguinId === mine.id ? null : mine.id);
      return;
    }
    if (selectedPenguinId && view.legalMoves[selectedPenguinId]?.includes(hexId)) {
      send({ type: 'move-penguin', penguinId: selectedPenguinId, hexId });
    }
  };

  const boardPenguins: HeyThatsMyFishBoardPenguin[] = [
    ...view.penguins.flatMap((penguin) =>
      penguin.hexId == null
        ? []
        : [
            {
              id: penguin.id,
              hexId: penguin.hexId,
              color: penguin.color,
              mine: penguin.playerId === myId,
              pickable: moving && Boolean(view.legalMoves[penguin.id]?.length),
              walkMs: motion.walkMs(penguin.id, penguin.hexId),
            },
          ],
    ),
    ...motion.riders,
  ];

  // ── A player who can no longer move leaves the game: say so once ──
  const strandedNames = view.players
    .filter((player) => player.eliminated)
    .map((player) => player.name)
    .join(', ');
  const [seenStranded, setSeenStranded] = useState(strandedNames);
  const [strandedNotice, setStrandedNotice] = useState<string | null>(null);
  if (strandedNames !== seenStranded) {
    setSeenStranded(strandedNames);
    const before = new Set(seenStranded.split(', '));
    const fresh = view.players
      .filter((player) => player.eliminated && !before.has(player.name))
      .map((player) => (player.id === myId ? 'คุณ' : player.name));
    setStrandedNotice(
      fresh.length > 0 && !gameOver
        ? `${fresh.join(', ')} เดินต่อไม่ได้ — เก็บแผ่นที่ยืนอยู่แล้วออกจากเกม`
        : null,
    );
  }
  useEffect(() => {
    if (!strandedNotice) return;
    const timer = window.setTimeout(() => setStrandedNotice(null), STRANDED_NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [strandedNotice]);

  // ── Who, in words ──
  let tone: TurnBannerTone = isMyTurn ? 'you' : 'other';
  let turnText: string;
  let hint: ReactNode;
  let buttons: ReactNode = null;

  if (gameOver) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
    hint = view.result?.reason ?? 'เกมจบแล้ว';
  } else if (placing) {
    turnText = isMyTurn ? 'ตาคุณ — วางเพนกวิน' : `${activeName} กำลังวางเพนกวิน`;
    hint = isMyTurn
      ? `แตะแผ่นปลา 1 ตัวที่ว่างเพื่อวางเพนกวิน — เหลืออีก ${me?.penguinsToPlace ?? 0} ตัว`
      : `รอ ${activeName} วางเพนกวิน`;
  } else if (isMyTurn) {
    turnText = 'ตาคุณ — เดินเพนกวิน';
    hint = selectedPenguin
      ? 'แตะแผ่นที่มีจุดเพื่อเดินเป็นเส้นตรง — แผ่นที่เดินออกมาเป็นของคุณ'
      : 'เลือกเพนกวินของคุณที่จะเดิน';
    if (selectedPenguin && movable.length > 1) {
      buttons = (
        <Button variant="secondary" onClick={() => choose(null)}>
          เปลี่ยนตัว
        </Button>
      );
    }
  } else {
    turnText = `${activeName} กำลังเดิน`;
    hint = me?.eliminated
      ? 'เพนกวินของคุณเดินต่อไม่ได้แล้ว — รอดูผลตอนจบเกม'
      : `รอ ${activeName} เดิน`;
  }

  const seats: HtmfSeatInfo[] = view.playerOrder.flatMap((playerId) => {
    const player = view.players.find((item) => item.id === playerId);
    if (!player) return [];
    const onIce = view.penguins.filter(
      (penguin) => penguin.playerId === playerId && penguin.hexId != null,
    ).length;
    const active = !gameOver && playerId === view.activePlayerId;
    const colour = `เพนกวินสี${HTMF_COLOR_LABEL[player.color]}`;
    return [
      {
        id: player.id,
        name: player.name,
        color: player.color,
        isMe: player.id === myId,
        active,
        eliminated: player.eliminated,
        waiting: placing ? player.penguinsToPlace : 0,
        onIce,
        fish: motion.scores[player.id]?.fish ?? player.fishScore,
        tiles: motion.scores[player.id]?.tiles ?? player.tileScore,
        status: player.eliminated
          ? 'เดินต่อไม่ได้ — ออกจากเกม'
          : active
            ? placing
              ? 'กำลังวางเพนกวิน'
              : 'กำลังเดิน'
            : colour,
      },
    ];
  });

  // ── Result ──
  const winners = new Set(view.result?.winners ?? []);
  const iWon = winners.has(myId);
  const ranked = rankHeyThatsMyFishPlayers(view.players);
  const standings: StandingsRow[] = ranked.map((player, index) => {
    const tiedAbove = ranked.findIndex(
      (other) => other.fishScore === player.fishScore && other.tileScore === player.tileScore,
    );
    return {
      id: player.id,
      playerId: player.id,
      name: player.name,
      isMe: player.id === myId,
      rank: (tiedAbove === -1 ? index : tiedAbove) + 1,
      value: `${player.fishScore} ปลา`,
      detail: (
        <span className="htmf-end__detail">
          <img src={htmfPenguinSrc(player.color)} alt="" draggable={false} />
          {player.tileScore} แผ่น
        </span>
      ),
    };
  });

  return (
    <>
      <GameTable
        className="htmf-page"
        topBar={
          <GameTopBar
            title="Hey, That's My Fish!"
            meta={placing ? 'วางเพนกวิน' : `น้ำแข็งเหลือ ${iceLeft} แผ่น`}
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            steps={
              <TurnSteps
                label="ช่วงของเกม"
                current={gameOver ? null : view.phase}
                steps={[
                  { id: 'placement', label: 'วางเพนกวิน' },
                  { id: 'move', label: 'เดินเก็บปลา' },
                ]}
              />
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={<HtmfSeats seats={seats} myId={myId} />}
        notice={
          strandedNotice && !gameOver ? (
            <Notice onDismiss={() => setStrandedNotice(null)}>{strandedNotice}</Notice>
          ) : undefined
        }
        actions={
          <ActionBar hint={hint} steady ariaLabel="การกระทำในตานี้">
            {buttons}
          </ActionBar>
        }
      >
        <HeyThatsMyFishBoard
          layout={DEFAULT_HEY_THATS_MY_FISH_LAYOUT}
          seaUrl={imageMap.heyThatsMyFish.sea}
          hexes={motion.hexes}
          penguins={boardPenguins}
          selectedHexId={selectedPenguin?.hexId ?? null}
          legalHexIds={legalHexIds}
          choosing={isMyTurn && (placing || selectedPenguin != null)}
          onHexClick={gameOver ? undefined : onHexClick}
        />
      </GameTable>

      {gameOver && !motion.busy ? (
        <GameOverModal
          titleId={GAME_OVER_TITLE_ID}
          gameId="hey-thats-my-fish"
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? (winners.size > 1 ? 'default' : 'win') : 'lose'}
          panelClassName="htmf-art"
        >
          <div className="htmf-end">
            <h2 id={GAME_OVER_TITLE_ID} className="htmf-end__title">
              {winners.size > 1 ? 'เสมอ' : iWon ? 'คุณชนะ!' : 'จบเกม'}
            </h2>
            {view.result?.reason ? <p className="htmf-end__reason">{view.result.reason}</p> : null}
            <Standings ariaLabel="ผลการแข่งขัน" rows={standings} />
          </div>
        </GameOverModal>
      ) : null}
    </>
  );
}
