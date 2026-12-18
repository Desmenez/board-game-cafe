export type GameCue = 'draw' | 'play' | 'reward' | 'challenge';
export function cue(ctx: AudioContext, kind: GameCue) {
  const start = ctx.currentTime;
  const reward = kind === 'reward';
  const notes = reward
    ? [660, 880, 1320]
    : kind === 'challenge'
      ? [390, 260]
      : [kind === 'draw' ? 540 : 190];
  notes.forEach((hz, i) => {
    const t = start + i * 0.075;
    const gain = ctx.createGain();
    const osc = ctx.createOscillator();
    osc.type = reward ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(reward ? hz : hz * 0.45, t + 0.09);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.09, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + (reward ? 0.33 : 0.12));
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.36);
  });
  if (reward) return;
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.12), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++)
    samples[i] = (Math.random() - 0.5) * 0.11 * (1 - i / samples.length) ** 2;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.connect(ctx.destination);
  noise.start();
}
