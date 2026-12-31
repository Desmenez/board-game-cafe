import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

import type { DrawFlight } from './useHandDrawAnimation';

type Props = {
  flights: DrawFlight[];
  onFlightComplete?: (cardId: string) => void;
};

const GLIDE = [0.22, 1, 0.36, 1] as const;
const SETTLE = [0.45, 0, 0.25, 1] as const;

/**
 * A drawn card in flight. It leaves the pile face down, travels on a curved path
 * (x and y ease differently), turns over mid-air, and lands at its slot's lean.
 */
export function PlayerHandDrawGhosts({ flights, onFlightComplete }: Props) {
  const reduced = useReducedMotion();

  return (
    <AnimatePresence>
      {flights.map((f) => {
        const duration = reduced ? 0.01 : f.durationMs / 1000;
        const delay = reduced ? 0 : f.delayMs / 1000;
        // Without face art there is nothing to turn over to: stay face down and cross-fade.
        const restY = f.flip && !f.previewSrc ? 180 : 0;
        const startRotate = f.flip ? (f.to.x >= f.from.x ? -10 : 10) : f.endRotate;

        return (
          <motion.div
            key={f.cardId}
            className="player-hand-draw-ghost"
            style={{
              width: f.size.width,
              height: f.size.height,
              marginLeft: -f.size.width / 2,
              marginTop: -f.size.height / 2,
            }}
            initial={{
              x: f.from.x,
              y: f.from.y,
              scale: f.startScale,
              rotate: startRotate,
              opacity: f.flip ? 1 : 0,
            }}
            animate={{
              x: f.to.x,
              y: f.to.y,
              scale: f.flip ? [f.startScale, 1.08, 1] : 1,
              rotate: f.endRotate,
              opacity: 1,
            }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{
              duration,
              delay,
              x: { duration, delay, ease: GLIDE },
              y: { duration, delay, ease: f.flip ? SETTLE : GLIDE },
              scale: { duration, delay, ease: 'easeOut', times: f.flip ? [0, 0.72, 1] : undefined },
              rotate: { duration, delay, ease: GLIDE },
              opacity: { duration: Math.min(duration, 0.16), delay },
            }}
            onAnimationComplete={() => onFlightComplete?.(f.cardId)}
          >
            <motion.div
              className="player-hand-draw-ghost__flip"
              initial={{ rotateY: f.flip ? 180 : 0 }}
              animate={{ rotateY: restY }}
              transition={{
                duration: duration * 0.6,
                delay: delay + duration * 0.14,
                ease: SETTLE,
              }}
            >
              <span className="player-hand-draw-ghost__side player-hand-draw-ghost__side--front">
                {f.previewSrc ? <img src={f.previewSrc} alt="" /> : null}
              </span>
              <span className="player-hand-draw-ghost__side player-hand-draw-ghost__side--back">
                {f.backSrc ? <img src={f.backSrc} alt="" /> : null}
              </span>
            </motion.div>
          </motion.div>
        );
      })}
    </AnimatePresence>
  );
}
