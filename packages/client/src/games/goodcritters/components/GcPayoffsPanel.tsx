import { useMemo, useState } from 'react';
import type {
  GoodCrittersPayoffOffer,
  GoodCrittersPayoffSide,
  GoodCrittersPlayerView,
} from 'shared';
import { Button } from '../../../components/ui';
import { cn } from '../../../utils/cn';
import {
  gcBribeUrl,
  gcCritterLabel,
  gcImgOnError,
  gcLootAlt,
  gcStandeeUrl,
  gcVoteTokenUrl,
} from '../art';
import { GcLootCard } from './GcLootCard';

type Props = {
  view: GoodCrittersPlayerView;
  myId: string;
  lockedIn: boolean;
  onChangeOffers: (offers: GoodCrittersPayoffOffer[]) => void;
};

export function GcPayoffsPanel({ view, myId, lockedIn, onChangeOffers }: Props) {
  const you = view.you;
  const [draftTargetId, setDraftTargetId] = useState<string | null>(null);
  const [draftSide, setDraftSide] = useState<GoodCrittersPayoffSide>('yes');
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);

  const usedTokenIndexes = useMemo(
    () => new Set(you.payoffOffers.map((o) => o.tokenIndex)),
    [you.payoffOffers],
  );
  const nextTokenIndex = ([0, 1] as const).find((i) => !usedTokenIndexes.has(i)) ?? null;

  const offeredIds = useMemo(() => {
    const ids = new Set<string>();
    for (const o of you.payoffOffers) {
      for (const c of o.offeredLoot) ids.add(c.id);
      for (const c of o.offeredPayoffs) ids.add(c.id);
    }
    return ids;
  }, [you.payoffOffers]);

  const availableStash = you.stash.filter((c) => !offeredIds.has(c.id));
  const availablePayoffs = you.payoffCards.filter((c) => !offeredIds.has(c.id));

  const toggleCard = (id: string) => {
    setSelectedCardIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const addOffer = () => {
    if (lockedIn || nextTokenIndex == null || !draftTargetId || selectedCardIds.length === 0) {
      return;
    }
    const next: GoodCrittersPayoffOffer[] = [
      ...you.payoffOffers.map((o) => ({
        tokenIndex: o.tokenIndex,
        targetId: o.targetId,
        side: o.side,
        offeredCardIds: [...o.offeredLoot.map((c) => c.id), ...o.offeredPayoffs.map((c) => c.id)],
      })),
      {
        tokenIndex: nextTokenIndex,
        targetId: draftTargetId,
        side: draftSide,
        offeredCardIds: selectedCardIds,
      },
    ];
    onChangeOffers(next);
    setSelectedCardIds([]);
    setDraftTargetId(null);
  };

  const clearOffers = () => {
    if (lockedIn) return;
    onChangeOffers([]);
    setSelectedCardIds([]);
  };

  const removeOffer = (tokenIndex: 0 | 1) => {
    if (lockedIn) return;
    onChangeOffers(
      you.payoffOffers
        .filter((o) => o.tokenIndex !== tokenIndex)
        .map((o) => ({
          tokenIndex: o.tokenIndex,
          targetId: o.targetId,
          side: o.side,
          offeredCardIds: [...o.offeredLoot.map((c) => c.id), ...o.offeredPayoffs.map((c) => c.id)],
        })),
    );
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-[var(--border-1)] bg-[var(--bg-elevated)] p-3">
      <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
        <img src={gcBribeUrl()} alt="" className="h-7 w-auto" onError={gcImgOnError} />
        Payoffs · เหลือ token {you.payoffTokensAvailable}/2
      </div>

      {/* Incoming */}
      {you.incomingPayoffOffers.length > 0 ? (
        <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2">
          <p className="mb-1 text-xs font-medium">สินบนที่เสนอให้คุณ</p>
          {you.incomingPayoffOffers.map((o) => {
            const briber = view.seats.find((s) => s.id === o.briberId);
            return (
              <div key={`${o.briberId}-${o.tokenIndex}`} className="mb-2 last:mb-0">
                <div className="mb-1 flex items-center gap-2 text-xs">
                  {briber ? (
                    <img
                      src={gcStandeeUrl(briber.critterId)}
                      alt=""
                      className="h-5 w-auto"
                      onError={gcImgOnError}
                    />
                  ) : null}
                  <span>{briber?.name ?? o.briberId}</span>
                  <img
                    src={gcVoteTokenUrl(briber?.critterId ?? you.critterId, o.side)}
                    alt={o.side === 'yes' ? 'YES' : 'NO!'}
                    className="h-5 w-auto"
                    onError={gcImgOnError}
                  />
                  <span>ขอให้เล่น {o.side === 'yes' ? 'Vote Yes' : 'Vote No'}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {o.offeredLoot.map((c) => (
                    <GcLootCard key={c.id} card={c} size="sm" />
                  ))}
                  {o.offeredPayoffs.map((c) => (
                    <img
                      key={c.id}
                      src={gcBribeUrl()}
                      alt="$1,000"
                      className="h-12 w-auto rounded border border-[var(--border-1)]"
                      onError={gcImgOnError}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {/* Public tokens on table */}
      {view.publicPayoffOffers.length > 0 ? (
        <div className="flex flex-wrap gap-2 text-xs text-[var(--text-muted)]">
          {view.publicPayoffOffers.map((o) => {
            const briber = view.seats.find((s) => s.id === o.briberId);
            const target = view.seats.find((s) => s.id === o.targetId);
            return (
              <span
                key={`${o.briberId}-${o.tokenIndex}`}
                className="inline-flex items-center gap-1 rounded border border-[var(--border-1)] px-1.5 py-0.5"
              >
                {briber ? (
                  <img
                    src={gcVoteTokenUrl(briber.critterId, o.side)}
                    alt=""
                    className="h-4 w-auto"
                    onError={gcImgOnError}
                  />
                ) : null}
                {briber?.name} → {target?.name} · Loot×{o.lootCount} Payoff×{o.payoffCount}
              </span>
            );
          })}
        </div>
      ) : null}

      {/* Your outgoing */}
      {you.payoffOffers.length > 0 ? (
        <div className="grid gap-2">
          <p className="text-xs font-medium">สินบนที่คุณเสนอ</p>
          {you.payoffOffers.map((o) => {
            const target = view.seats.find((s) => s.id === o.targetId);
            return (
              <div
                key={o.tokenIndex}
                className="flex flex-wrap items-center gap-2 rounded border border-[var(--border-1)] p-2"
              >
                <img
                  src={gcVoteTokenUrl(you.critterId, o.side)}
                  alt={o.side}
                  className="h-6 w-auto"
                  onError={gcImgOnError}
                />
                <span className="text-xs">→ {target?.name}</span>
                {o.offeredLoot.map((c) => (
                  <GcLootCard key={c.id} card={c} size="sm" className="!h-10 !w-7" />
                ))}
                {o.offeredPayoffs.map((c) => (
                  <img
                    key={c.id}
                    src={gcBribeUrl()}
                    alt="$1k"
                    className="h-10 w-auto"
                    onError={gcImgOnError}
                  />
                ))}
                {!lockedIn ? (
                  <Button size="xs" variant="ghost" onClick={() => removeOffer(o.tokenIndex)}>
                    ลบ
                  </Button>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}

      {/* Composer */}
      {!lockedIn && nextTokenIndex != null ? (
        <div className="grid gap-2 border-t border-[var(--border-1)] pt-2">
          <p className="text-xs text-[var(--text-muted)]">
            เสนอสินบนใหม่ (token #{nextTokenIndex + 1}) — เลือกเป้าหมาย · YES/NO · ของ
          </p>
          <div className="flex flex-wrap gap-1">
            {view.seats
              .filter((s) => s.id !== myId)
              .map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={cn(
                    'inline-flex items-center gap-1 rounded border px-1.5 py-1 text-xs',
                    draftTargetId === s.id
                      ? 'border-[var(--accent)] bg-[var(--accent)]/15'
                      : 'border-[var(--border-1)]',
                  )}
                  onClick={() => setDraftTargetId(s.id)}
                >
                  <img
                    src={gcStandeeUrl(s.critterId)}
                    alt={gcCritterLabel(s.critterId)}
                    className="h-5 w-auto"
                    onError={gcImgOnError}
                  />
                  {s.name}
                </button>
              ))}
          </div>
          <div className="flex gap-2">
            {(['yes', 'no'] as const).map((side) => (
              <button
                key={side}
                type="button"
                className={cn(
                  'rounded border p-1',
                  draftSide === side ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]' : '',
                )}
                onClick={() => setDraftSide(side)}
              >
                <img
                  src={gcVoteTokenUrl(you.critterId, side)}
                  alt={side === 'yes' ? 'YES' : 'NO!'}
                  className="h-8 w-auto"
                  onError={gcImgOnError}
                />
              </button>
            ))}
          </div>
          <div>
            <p className="mb-1 text-xs">Payoff $1,000</p>
            <div className="flex flex-wrap gap-1">
              {availablePayoffs.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={cn(
                    'rounded border p-0.5',
                    selectedCardIds.includes(c.id)
                      ? 'border-[var(--accent)]'
                      : 'border-transparent',
                  )}
                  onClick={() => toggleCard(c.id)}
                >
                  <img
                    src={gcBribeUrl()}
                    alt="$1,000"
                    className="h-10 w-auto"
                    onError={gcImgOnError}
                  />
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1 text-xs">Loot จาก Stash</p>
            <div className="flex flex-wrap gap-1">
              {availableStash.map((c) => (
                <GcLootCard
                  key={c.id}
                  card={c}
                  size="sm"
                  selected={selectedCardIds.includes(c.id)}
                  onClick={() => toggleCard(c.id)}
                />
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              disabled={!draftTargetId || selectedCardIds.length === 0}
              onClick={addOffer}
            >
              เพิ่มสินบน
            </Button>
            {you.payoffOffers.length > 0 ? (
              <Button size="sm" variant="secondary" onClick={clearOffers}>
                ล้างสินบนทั้งหมด
              </Button>
            ) : null}
          </div>
          {selectedCardIds.length > 0 ? (
            <p className="text-[10px] text-[var(--text-muted)]">
              เลือกแล้ว {selectedCardIds.length} ใบ
              {selectedCardIds
                .map((id) => {
                  const loot = you.stash.find((c) => c.id === id);
                  return loot ? ` · ${gcLootAlt(loot)}` : ' · $1k';
                })
                .join('')}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
