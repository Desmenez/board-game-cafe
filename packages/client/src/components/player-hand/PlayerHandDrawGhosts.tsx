import { motion, AnimatePresence } from 'motion/react';

import type { DrawFlight } from './useHandDrawAnimation';

type Props = {
  flights: DrawFlight[];
  onFlightComplete?: (cardId: string) => void;
};

export function PlayerHandDrawGhosts({ flights, onFlightComplete }: Props) {
  return (
    <AnimatePresence>
      {flights.map((f) => (
        <motion.div
          key={f.cardId}
          className="player-hand-draw-ghost"
          initial={{
            left: f.from.x,
            top: f.from.y,
            x: '-50%',
            y: '-50%',
            scale: f.dimensions ? 1 : 0.55,
            opacity: 0.95,
          }}
          animate={{
            left: f.to.x,
            top: f.to.y,
            scale: f.dimensions?.endScale ?? 1,
            opacity: 1,
          }}
          exit={{ opacity: 0, scale: 0.85 }}
          transition={{
            duration: (f.flightMs ?? 420) / 1000,
            ease: f.flightMs ? [0.36, 0.05, 0.32, 1] : [0.22, 1, 0.36, 1],
          }}
          style={{ position: 'fixed', width: f.dimensions?.width, height: f.dimensions?.height }}
          onAnimationComplete={() => onFlightComplete?.(f.cardId)}
        >
          {f.previewSrc ? <img src={f.previewSrc} alt="" /> : null}
        </motion.div>
      ))}
    </AnimatePresence>
  );
}
