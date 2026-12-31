import { useEffect, useState, type CSSProperties } from 'react';
import { useReducedMotion } from 'motion/react';
import type { WavelengthPlayerView, WavelengthTeam } from 'shared';
import { fly, seatAnchor } from '../../components/game-kit';
import {
  WL_CHIP_FLY_MS,
  WL_STEP_MS,
  wlAnchor,
  wlOtherTeam,
  wlSeatNeedleColor,
} from './wavelengthView';

/**
 * The reveal, one step at a time: every guesser's needle swings out (when each has
 * their own), the screen opens on the target, then the points travel to whoever won them.
 */
export type WlRevealStage = 'needles' | 'opening' | 'scoring' | 'done';

type RevealChip = {
  /** Whose score it joins: `team:<team>` or a player id. */
  key: string;
  points: number;
  from: string;
  to: string;
  team?: WavelengthTeam;
  color?: string;
};

type RevealPlan = { ownNeedles: boolean; chips: RevealChip[] };

const CHIP_PX = 44;
/** Time between two chips leaving, so each can be read. */
const TEAM_CHIP_GAP_MS = WL_STEP_MS;
const SEAT_CHIP_GAP_MS = 380;

export function wlTeamScoreKey(team: WavelengthTeam) {
  return `team:${team}`;
}

function buildPlan(view: WavelengthPlayerView): RevealPlan | null {
  const breakdown = view.revealBreakdown;
  if (!breakdown) return null;
  if (view.mode === 'pairs') {
    const chips = (breakdown.pairScores ?? [])
      .filter((row) => row.points > 0)
      // Guessers first, the clue-giver's share last: it is earned by their hits.
      .sort((a, b) => Number(a.playerId === view.psychicId) - Number(b.playerId === view.psychicId))
      .map((row) => ({
        key: row.playerId,
        points: row.points,
        from: row.playerId === view.psychicId ? wlAnchor.hub : wlAnchor.tip(row.playerId),
        to: seatAnchor(row.playerId),
        color: wlSeatNeedleColor(view.playerOrder.indexOf(row.playerId)),
      }));
    return { ownNeedles: true, chips };
  }
  const opposing = wlOtherTeam(view.activeTeam);
  const chips: RevealChip[] = [];
  if (breakdown.activeScore > 0) {
    chips.push({
      key: wlTeamScoreKey(view.activeTeam),
      points: breakdown.activeScore,
      from: wlAnchor.tip('main'),
      to: wlAnchor.pawn(view.activeTeam),
      team: view.activeTeam,
    });
  }
  if (breakdown.opposingScore > 0) {
    chips.push({
      key: wlTeamScoreKey(opposing),
      points: breakdown.opposingScore,
      from: wlAnchor.guess,
      to: wlAnchor.pawn(opposing),
      team: opposing,
    });
  }
  return { ownNeedles: false, chips };
}

/** A fixed-size spot centred on an anchor, so the chip does not take the anchor's size. */
function chipSpot(anchor: string): DOMRect | null {
  for (const el of document.querySelectorAll(`[data-fly-anchor="${CSS.escape(anchor)}"]`)) {
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return new DOMRect(
        rect.left + rect.width / 2 - CHIP_PX / 2,
        rect.top + rect.height / 2 - CHIP_PX / 2,
        CHIP_PX,
        CHIP_PX,
      );
    }
  }
  return null;
}

export function useWlReveal(view: WavelengthPlayerView) {
  const reduceMotion = useReducedMotion();
  const [seenPhase, setSeenPhase] = useState(view.phase);
  const [plan, setPlan] = useState<RevealPlan | null>(null);
  const [stage, setStage] = useState<WlRevealStage>('done');
  /** Points still on their way, by score key. They are not counted until they land. */
  const [pending, setPending] = useState<Record<string, number>>({});

  if (view.phase !== seenPhase) {
    // Derived during render, so the new scores are never drawn before the reveal starts.
    setSeenPhase(view.phase);
    const next = view.phase === 'reveal' && !reduceMotion ? buildPlan(view) : null;
    setPlan(next);
    setStage(next ? (next.ownNeedles ? 'needles' : 'opening') : 'done');
    setPending(next ? Object.fromEntries(next.chips.map((chip) => [chip.key, chip.points])) : {});
  }

  useEffect(() => {
    if (!plan) return;
    const timers: number[] = [];
    const at = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms));
    const land = (key: string) =>
      setPending((current) => {
        if (!(key in current)) return current;
        const rest = { ...current };
        delete rest[key];
        return rest;
      });

    const openAt = plan.ownNeedles ? WL_STEP_MS + 100 : 0;
    const scoreAt = openAt + WL_STEP_MS + 200;
    const gap = plan.ownNeedles ? SEAT_CHIP_GAP_MS : TEAM_CHIP_GAP_MS;

    if (plan.ownNeedles) at(openAt, () => setStage('opening'));
    at(scoreAt, () => setStage('scoring'));
    plan.chips.forEach((chip, index) => {
      at(scoreAt + 150 + index * gap, () => {
        const from = chipSpot(chip.from);
        const flying =
          from != null &&
          fly({
            node: (
              <span
                className="wl-chip wl-art"
                data-team={chip.team}
                style={chip.color ? ({ '--wl-chip': chip.color } as CSSProperties) : undefined}
              >
                +{chip.points}
              </span>
            ),
            from,
            to: chip.to,
            duration: WL_CHIP_FLY_MS,
            onLand: () => land(chip.key),
          });
        if (!flying) land(chip.key);
      });
    });
    const lastChipAt = plan.chips.length > 0 ? 150 + (plan.chips.length - 1) * gap : 0;
    at(scoreAt + lastChipAt + (plan.chips.length > 0 ? WL_CHIP_FLY_MS : 0) + 350, () => {
      setPending({});
      setStage('done');
    });
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [plan]);

  return {
    stage,
    /** The reveal is still playing: hold the button that ends the round. */
    busy: plan != null && stage !== 'done',
    pending,
  };
}
