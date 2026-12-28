import { useState } from 'react';
import type { BtcTileColor, BtcTileValue } from 'shared';
import { GameCardActionModal } from '../../../components/game-shell';
import { Button } from '../../../components/ui';
import { btcTileUrlByParts, BTC_COLOR_LABEL_TH } from '../art';
import { BtcCipherTile } from './BtcCipherTile';

type GuessTile = { value: BtcTileValue; color: BtcTileColor };

type Props = {
  open: boolean;
  tileCount: 4 | 5;
  columns: readonly string[];
  onClose: () => void;
  onSubmit: (tiles: GuessTile[]) => void;
};

const VALUES: BtcTileValue[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function sortGuess(tiles: GuessTile[]): GuessTile[] {
  const order: Record<BtcTileColor, number> = { black: 0, green: 1, white: 2 };
  return [...tiles].sort((a, b) => {
    if (a.value !== b.value) return a.value - b.value;
    return order[a.color] - order[b.color];
  });
}

export function BtcGuessModal({ open, tileCount, columns, onClose, onSubmit }: Props) {
  const [tiles, setTiles] = useState<GuessTile[]>(() =>
    Array.from({ length: tileCount }, () => ({
      value: 0 as BtcTileValue,
      color: 'black' as BtcTileColor,
    })),
  );

  if (!open) return null;

  const hero = tiles[0]!;

  return (
    <GameCardActionModal
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      titleId="btc-guess-title"
      title="ส่งคำเดา"
      description="ต้องระบุเลขและสีครบทุกตำแหน่ง จากซ้ายไปขวา (เรียงน้อย→มาก)"
      cardSrc={btcTileUrlByParts(hero.color, hero.value)}
      cardAlt={`${BTC_COLOR_LABEL_TH[hero.color]} ${hero.value}`}
      cardAspectRatio="4 / 5"
      footer={
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={onClose}>
            ยกเลิก
          </Button>
          <Button
            type="button"
            onClick={() => {
              onSubmit(
                tiles.map((t) => ({
                  value: t.value,
                  color: t.value === 5 ? 'green' : t.color,
                })),
              );
            }}
          >
            ส่งคำเดา
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap justify-center gap-2">
          {tiles.map((t, i) => (
            <div key={i} className="flex w-20 flex-col items-center gap-1">
              <span className="text-xs text-[var(--text-muted)]">{columns[i]}</span>
              <BtcCipherTile tile={t} size="sm" />
              <select
                className="w-full rounded border bg-[var(--bg-page)] px-1 py-0.5 text-xs"
                value={t.value}
                onChange={(e) => {
                  const value = Number(e.target.value) as BtcTileValue;
                  setTiles((prev) => {
                    const next = [...prev];
                    const color =
                      value === 5 ? 'green' : next[i]!.color === 'green' ? 'black' : next[i]!.color;
                    next[i] = { value, color: value === 5 ? 'green' : color };
                    return next;
                  });
                }}
              >
                {VALUES.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
              <select
                className="w-full rounded border bg-[var(--bg-page)] px-1 py-0.5 text-xs"
                value={t.color}
                disabled={t.value === 5}
                onChange={(e) => {
                  const color = e.target.value as BtcTileColor;
                  setTiles((prev) => {
                    const next = [...prev];
                    next[i] = { ...next[i]!, color };
                    return next;
                  });
                }}
              >
                {(['black', 'white', 'green'] as const).map((c) => (
                  <option key={c} value={c} disabled={c === 'green' && t.value !== 5}>
                    {BTC_COLOR_LABEL_TH[c]}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="w-full"
          onClick={() => setTiles((t) => sortGuess(t))}
        >
          เรียงให้ก่อนส่ง
        </Button>
      </div>
    </GameCardActionModal>
  );
}
