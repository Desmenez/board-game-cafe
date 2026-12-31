import { useState } from 'react';
import type { ExplodingKittensPlayerView } from 'shared';
import type { GameEvent } from '../../../components/game-kit';

const LOG_MAX = 30;

type LogState = { signature: string; seq: number; log: GameEvent[] };

function signatureOf(gs: ExplodingKittensPlayerView): string {
  return `${gs.lastEvent ?? ''}|${gs.discardCount}|${gs.drawPileCount}`;
}

/** The server only sends the latest event line; this keeps the recent ones, newest first. */
export function useEkLog(gs: ExplodingKittensPlayerView): GameEvent[] {
  const signature = signatureOf(gs);
  const [state, setState] = useState<LogState>(() => ({
    signature,
    seq: 1,
    log: gs.lastEvent ? [{ id: 'event-0', text: gs.lastEvent }] : [],
  }));

  if (state.signature !== signature) {
    const text = gs.lastEvent;
    // A fresh deal: nothing discarded yet and no event line.
    const fresh = !text && gs.discardCount === 0;
    setState({
      signature,
      seq: state.seq + 1,
      log: fresh
        ? []
        : text && text !== state.log[0]?.text
          ? [{ id: `event-${state.seq}`, text }, ...state.log].slice(0, LOG_MAX)
          : state.log,
    });
  }

  return state.log;
}
