import { useCallback, useMemo, useState } from 'react';
import type { CamelUpColor, CamelUpDesertEffect, CamelUpPlayerView } from 'shared';
import {
  ActionBar,
  EventFeed,
  GameTable,
  GameTopBar,
  TurnBanner,
  useFlightsOnChange,
  type GameEvent,
  type TurnBannerTone,
} from '../../components/game-kit';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { CamelUpBoard } from './components/CamelUpBoard';
import { CamelUpGameOver } from './components/CamelUpGameOver';
import { CamelUpLegBets } from './components/CamelUpLegBets';
import { CamelUpLegEnd } from './components/CamelUpLegEnd';
import { CamelUpOverall, RaceCard, type OverallKind } from './components/CamelUpOverall';
import { CamelUpRace } from './components/CamelUpRace';
import { CamelUpSeats } from './components/CamelUpSeats';
import { camelUpDesertTileUrl, camelUpLegBetTileUrl } from './lib/assetMeta';
import { CAMEL_COLOR_LABEL, DESERT_LABEL, localizeCamelEvent } from './lib/camelMeta';
import { camelUpFlights } from './lib/camelUpFlights';
import { colorsForActionType, hasActionType, spacesForDesert } from './lib/camelUpLegalActions';
import type { CamelTrackView } from './lib/camelUpTrackMove';
import { useCamelTrackAnimation, type MovingStackState } from './lib/useCamelTrackAnimation';
import './camel-up.css';

type Props = {
  gameState: CamelUpPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

/** What the viewer has picked on the table and not yet confirmed. */
type Choice =
  | { kind: 'leg'; color: CamelUpColor }
  | { kind: 'desert'; effect: CamelUpDesertEffect; space: number | null }
  | { kind: 'overall'; bet: OverallKind; color: CamelUpColor };

const EFFECTS: CamelUpDesertEffect[] = ['oasis', 'mirage'];
const NO_COLORS: ReadonlySet<CamelUpColor> = new Set();
const LOG_LIMIT = 40;

/**
 * State that belongs to one moment of the game: it reads as `initial` again as
 * soon as `key` changes, with no effect needed to clear it.
 */
function useMomentState<T>(key: string, initial: T) {
  const [box, setBox] = useState({ key, value: initial });
  const value = box.key === key ? box.value : initial;
  const set = useCallback(
    (next: T | ((current: T) => T)) =>
      setBox((current) => {
        const base = current.key === key ? current.value : initial;
        return {
          key,
          value: typeof next === 'function' ? (next as (current: T) => T)(base) : next,
        };
      }),
    [key, initial],
  );
  return [value, set] as const;
}

/** The server sends only the latest event; keep the ones seen since this page opened. */
function useEventLog(key: string, text: string): GameEvent[] {
  const [log, setLog] = useState<{ key: string; events: GameEvent[] }>({ key: '', events: [] });
  if (log.key !== key) {
    const events = text
      ? [{ id: `${log.events.length}:${key}`, text: localizeCamelEvent(text) }, ...log.events]
      : log.events;
    setLog({ key, events: events.slice(0, LOG_LIMIT) });
  }
  return log.events;
}

/** The track with the walking stack put back where it currently is. */
function withMovingStack(track: CamelTrackView, moving: MovingStackState | null): CamelTrackView {
  if (!moving) return track;
  const under = track[moving.space]?.colors ?? [];
  return { ...track, [moving.space]: { colors: [...under, ...moving.colors] } };
}

export function CamelUpGame({ gameState: gs, myId, sendAction, onLeave, onRestart }: Props) {
  const live = gs.phase === 'leg_play';
  const isMyTurn = live && gs.activePlayerId === myId && gs.canAct;
  useYourTurnToast(isMyTurn);

  const { displayTrack, movingStack, isAnimating } = useCamelTrackAnimation(
    gs.track,
    gs.lastRoll,
    gs.desertTiles,
  );
  const raceTrack = useMemo(
    () => withMovingStack(displayTrack, movingStack),
    [displayTrack, movingStack],
  );

  const momentKey = `${gs.phase}|${gs.leg}|${gs.activePlayerId}|${gs.rolledDice.length}|${gs.lastEvent}`;
  const [choice, setChoice] = useMomentState<Choice | null>(momentKey, null);
  const events = useEventLog(momentKey, gs.lastEvent);
  useFlightsOnChange(gs, camelUpFlights);

  const me = gs.players.find((player) => player.id === myId);
  const activeName = gs.players.find((player) => player.id === gs.activePlayerId)?.name ?? '';

  const legal = useMemo(() => {
    const actions = isMyTurn ? gs.legalActions : [];
    return {
      roll: hasActionType(actions, 'take-pyramid-tile'),
      leg: new Set(
        actions.flatMap((action) => (action.type === 'take-leg-bet-tile' ? [action.color] : [])),
      ),
      desert: spacesForDesert(actions),
      winner: new Set(colorsForActionType(actions, 'bet-overall-winner')),
      loser: new Set(colorsForActionType(actions, 'bet-overall-loser')),
    };
  }, [gs.legalActions, isMyTurn]);

  const pickLeg = (color: CamelUpColor) =>
    setChoice((current) =>
      current?.kind === 'leg' && current.color === color ? null : { kind: 'leg', color },
    );
  const pickOverall = (bet: OverallKind, color: CamelUpColor) =>
    setChoice((current) =>
      current?.kind === 'overall' && current.bet === bet && current.color === color
        ? null
        : { kind: 'overall', bet, color },
    );
  const pickSpace = (space: number) =>
    setChoice((current) => (current?.kind === 'desert' ? { ...current, space } : current));

  const confirm = () => {
    if (!choice) return;
    if (choice.kind === 'leg') sendAction({ type: 'take-leg-bet-tile', color: choice.color });
    if (choice.kind === 'overall') {
      sendAction({
        type: choice.bet === 'winner' ? 'bet-overall-winner' : 'bet-overall-loser',
        color: choice.color,
      });
    }
    if (choice.kind === 'desert' && choice.space !== null) {
      sendAction({ type: 'place-desert-tile', space: choice.space, effect: choice.effect });
    }
    setChoice(null);
  };

  let turnTone: TurnBannerTone = 'other';
  let turnText = `ตาของ ${activeName}`;
  if (gs.phase === 'game_over') {
    turnTone = 'waiting';
    turnText = 'การแข่งขันจบแล้ว';
  } else if (gs.phase === 'leg_scoring') {
    turnTone = 'waiting';
    turnText = `จบ Leg ${gs.leg} — จ่ายเดิมพัน`;
  } else if (isMyTurn) {
    turnTone = 'you';
    turnText = 'ตาคุณ — เลือกทำ 1 อย่าง';
  }

  const legTop =
    choice?.kind === 'leg'
      ? gs.legBetStacks.find((stack) => stack.color === choice.color)?.values[0]
      : undefined;

  let hint: string;
  let tray = null;
  if (!isMyTurn) {
    hint = events[0]?.text ? String(events[0].text) : live ? `รอ ${activeName}` : '';
  } else if (choice?.kind === 'leg') {
    hint = 'ถ้าอูฐตัวนี้นำตอนจบ Leg คุณได้ตามแผ่น';
    tray = (
      <span className="cu-pick">
        {legTop !== undefined ? (
          <img src={camelUpLegBetTileUrl(choice.color, legTop)} alt="" />
        ) : null}
        {CAMEL_COLOR_LABEL[choice.color]} · {legTop} EP
      </span>
    );
  } else if (choice?.kind === 'overall') {
    hint = 'คนอื่นเห็นว่าคุณวาง แต่ไม่เห็นสี';
    tray = (
      <span className="cu-pick">
        <RaceCard color={choice.color} />
        {choice.bet === 'winner' ? 'ชนะทั้งเกม' : 'แพ้ทั้งเกม'} · {CAMEL_COLOR_LABEL[choice.color]}
      </span>
    );
  } else if (choice?.kind === 'desert') {
    hint =
      choice.space === null
        ? 'แตะช่องที่ไฮไลต์บนสนาม'
        : choice.effect === 'oasis'
          ? 'อูฐที่มาหยุดช่องนี้เดินต่ออีก 1 ช่อง · คุณได้ 1 EP'
          : 'อูฐที่มาหยุดช่องนี้ถอย 1 ช่อง · คุณได้ 1 EP';
    tray = (
      <span className="cu-effects" role="group" aria-label="ด้านของ Desert tile">
        {EFFECTS.map((effect) => (
          <button
            key={effect}
            type="button"
            className="cu-effect"
            aria-pressed={choice.effect === effect}
            aria-label={DESERT_LABEL[effect]}
            onClick={() => setChoice({ ...choice, effect })}
          >
            <img src={camelUpDesertTileUrl(effect)} alt="" />
            <span className="cu-effect__name">{effect === 'oasis' ? 'Oasis' : 'Mirage'}</span>
            {effect === 'oasis' ? '+1' : '−1'}
          </button>
        ))}
      </span>
    );
  } else {
    hint = 'ทอยลูกเต๋า หรือแตะ Leg bet / การ์ดเดิมพันบนโต๊ะ';
  }

  const placing =
    choice?.kind === 'desert'
      ? { effect: choice.effect, space: choice.space, spaces: legal.desert }
      : null;

  return (
    <>
      <GameTable
        className="cu-page"
        topBar={
          <GameTopBar
            title="Camel Up"
            meta={`Leg ${gs.leg}`}
            turn={<TurnBanner tone={turnTone}>{turnText}</TurnBanner>}
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <CamelUpSeats
            gameState={gs}
            myId={myId}
            log={<EventFeed events={events} emptyText="ยังไม่มีอะไรเกิดขึ้น" />}
          />
        }
        actions={
          <ActionBar steady hint={hint} tray={tray}>
            {isMyTurn && choice ? (
              <>
                <Button variant="secondary" onClick={() => setChoice(null)}>
                  ยกเลิก
                </Button>
                <Button
                  variant="primary"
                  disabled={choice.kind === 'desert' && choice.space === null}
                  onClick={confirm}
                >
                  {choice.kind === 'leg'
                    ? 'หยิบ Leg bet'
                    : choice.kind === 'overall'
                      ? 'วางคว่ำ'
                      : choice.space === null
                        ? 'เลือกช่อง'
                        : `วางช่อง ${choice.space}`}
                </Button>
              </>
            ) : null}
            {isMyTurn && !choice ? (
              <>
                <Button
                  variant="secondary"
                  disabled={legal.desert.length === 0}
                  onClick={() => setChoice({ kind: 'desert', effect: 'oasis', space: null })}
                >
                  {me?.desertOnTrack ? 'ย้าย Desert tile' : 'Desert tile'}
                </Button>
                <Button
                  variant="primary"
                  disabled={!legal.roll}
                  onClick={() => sendAction({ type: 'take-pyramid-tile' })}
                >
                  ทอย Pyramid +1 EP
                </Button>
              </>
            ) : null}
          </ActionBar>
        }
      >
        <div className="cu-stage">
          <div className="cu-stage__grid">
            <CamelUpBoard
              track={displayTrack}
              movingStack={movingStack}
              desertTiles={gs.desertTiles}
              players={gs.players}
              myId={myId}
              placing={placing}
              onPickSpace={pickSpace}
            />
            <CamelUpRace leg={gs.leg} track={raceTrack} rolledDice={gs.rolledDice} />
            <CamelUpLegBets
              stacks={gs.legBetStacks}
              open={me?.legBet ? NO_COLORS : legal.leg}
              picked={choice?.kind === 'leg' ? choice.color : null}
              onPick={pickLeg}
            />
            <CamelUpOverall
              players={gs.players}
              placements={{
                winner: gs.overallWinnerPlacements ?? [],
                loser: gs.overallLoserPlacements ?? [],
              }}
              hand={{ winner: gs.raceCardsWinnerInHand, loser: gs.raceCardsLoserInHand }}
              myBets={gs.myOverallBets ?? []}
              open={{ winner: legal.winner, loser: legal.loser }}
              picked={choice?.kind === 'overall' ? { kind: choice.bet, color: choice.color } : null}
              onPick={pickOverall}
            />
          </div>
        </div>
      </GameTable>

      {gs.phase === 'leg_scoring' && gs.legScoringSummary && !isAnimating ? (
        <CamelUpLegEnd
          summary={gs.legScoringSummary}
          players={gs.players}
          myId={myId}
          onContinue={() => sendAction({ type: 'continue-after-leg' })}
        />
      ) : null}

      {gs.phase === 'game_over' && !isAnimating ? (
        <CamelUpGameOver gameState={gs} myId={myId} onLeave={onLeave} onRestart={onRestart} />
      ) : null}
    </>
  );
}
