import type { SpotsAction, SpotsDieValue, SpotsPlayerView } from 'shared';
import { Button, Dice } from '../../../components/ui';
import { cn } from '../../../utils/cn';

type Props = {
  view: SpotsPlayerView;
  send: (action: SpotsAction) => void;
  selectedDieIndex: number | null;
  onSelectDieIndex: (index: number | null) => void;
};

export function SpotsActionPanel({
  view,
  send,
  selectedDieIndex,
  onSelectDieIndex,
}: Props) {
  const turn = view.turn;
  const me = view.players.find((p) => p.id === view.myPlayerId);

  if (!view.canAct || !me) {
    return (
      <div className="rounded-xl border border-white/10 bg-[var(--bg-elevated)] p-3 text-center text-sm text-ink-2">
        รอผู้เล่นอื่น…
      </div>
    );
  }

  if (turn.mode === 'choose') {
    return (
      <div className="space-y-2 rounded-xl border border-white/10 bg-[var(--bg-elevated)] p-3">
        <p className="text-sm text-ink-2">เลือกทริกด้านบน หรือ Score หมาที่ครบช่อง</p>
        <Button
          variant="secondary"
          disabled={!me.canSlowScore}
          onClick={() => send({ type: 'slow-score' })}
        >
          Score (Slow)
        </Button>
      </div>
    );
  }

  if (turn.mode === 'may-roll' || turn.mode === 'may-repeat') {
    const label = turn.mode === 'may-repeat' ? 'ทอยอีก 1 ลูก?' : 'ทอยเพิ่มไหม?';
    const canRoll = view.diceSupply > 0;
    return (
      <div className="space-y-2 rounded-xl border border-white/10 bg-[var(--bg-elevated)] p-3">
        <p className="text-sm font-medium">{label}</p>
        {!canRoll ? (
          <p className="text-xs text-amber-300">ลูกเต๋าในกองหมด — ทอยเพิ่มไม่ได้</p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            disabled={!canRoll}
            onClick={() => send({ type: 'decide-optional', doIt: true })}
          >
            ทอย {turn.optionalCount}
          </Button>
          <Button variant="ghost" onClick={() => send({ type: 'decide-optional', doIt: false })}>
            {turn.mode === 'may-repeat' ? 'หยุด' : 'ข้าม'}
          </Button>
        </div>
      </div>
    );
  }

  if (turn.mode === 'fetch-choose') {
    const counts = new Map<SpotsDieValue, number>();
    for (const v of turn.fetchRoll) {
      counts.set(v, (counts.get(v) ?? 0) + 1);
    }
    return (
      <div className="space-y-3 rounded-xl border border-white/10 bg-[var(--bg-elevated)] p-3">
        <p className="text-sm font-medium">Fetch — เลือกเลขที่จะเก็บทั้งหมด</p>
        <div className="flex flex-wrap gap-1.5">
          {turn.fetchRoll.map((v, i) => (
            <Dice key={i} value={v} size="sm" aria-label={`${v}`} />
          ))}
        </div>
        {turn.canReroll && me.treats > 0 ? (
          <Button variant="secondary" size="sm" onClick={() => send({ type: 'reroll-with-treat' })}>
            รีโรลด้วยขนม ({me.treats})
          </Button>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {([1, 2, 3, 4, 5, 6] as SpotsDieValue[]).map((v) => {
            const n = counts.get(v) ?? 0;
            return (
              <Button
                key={v}
                variant={n > 0 ? 'primary' : 'ghost'}
                size="sm"
                disabled={n === 0}
                onClick={() => send({ type: 'choose-fetch-number', value: v })}
              >
                {v} ×{n}
              </Button>
            );
          })}
        </div>
      </div>
    );
  }

  if (turn.mode === 'placing') {
    const pending = turn.pending.filter((d) => !d.resolved);
    const active =
      selectedDieIndex != null
        ? turn.pending.find((d) => d.index === selectedDieIndex && !d.resolved)
        : null;

    return (
      <div className="space-y-3 rounded-xl border border-white/10 bg-[var(--bg-elevated)] p-3">
        <p className="text-sm font-medium">วางบนช่องที่ตรงกัน หรือฝังใน Yard</p>
        <div className="flex flex-wrap gap-2">
          {pending.map((die) => (
            <button
              key={die.index}
              type="button"
              onClick={() => onSelectDieIndex(die.index)}
              className={cn(
                'rounded-md p-1 transition',
                selectedDieIndex === die.index && 'ring-2 ring-[var(--color-pear)]',
              )}
            >
              <Dice value={die.value} size="md" aria-label={`${die.value}`} />
            </button>
          ))}
        </div>
        {turn.canReroll && me.treats > 0 ? (
          <Button variant="secondary" size="sm" onClick={() => send({ type: 'reroll-with-treat' })}>
            รีโรลทั้งชุดด้วยขนม ({me.treats})
          </Button>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={active == null}
            onClick={() => {
              if (selectedDieIndex == null) return;
              send({ type: 'bury-die', dieIndex: selectedDieIndex });
              onSelectDieIndex(null);
            }}
          >
            ฝังลูกที่เลือก
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              send({ type: 'bury-remaining' });
              onSelectDieIndex(null);
            }}
          >
            ฝังที่เหลือทั้งหมด
          </Button>
        </div>
        {active ? (
          <p className="text-xs text-ink-2">
            เลือกแล้วแต้ม {active.value} — แตะช่องว่างบนหมาที่ตรงกัน
          </p>
        ) : (
          <p className="text-xs text-ink-3">แตะลูกเต๋าก่อน แล้วแตะช่องบนหมา</p>
        )}
      </div>
    );
  }

  return null;
}
