import { useGameMotion } from '../../components/game-motion/useGameMotion';

type GcMotionMove = { kind: 'noop' };

/**
 * Sound toggle + hook wiring. Full card-flight motion can be layered later
 * once the engine emits a public `motion` event seq (like UpOrDown).
 */
export function useGoodCrittersMotion() {
  return useGameMotion<GcMotionMove>({
    event: undefined,
    rootSelector: '.gc-page',
    soundKey: 'goodcritters.sound',
    getCue: () => 'draw',
    resolve: () => null,
  });
}
