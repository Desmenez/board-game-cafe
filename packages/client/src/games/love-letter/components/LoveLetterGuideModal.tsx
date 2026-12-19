import { LOVE_LETTER_CLASSIC_COUNTS, loveLetterRank } from 'shared';
import { Button, Dialog } from '../../../components/ui';
import { GUIDE_ROLES_HIGH_TO_LOW, ROLE_GUIDE_TH, ROLE_NAME } from '../lib/cardMeta';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function LoveLetterGuideModal({ open, onOpenChange }: Props) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      aria-labelledby="ll-guide-title"
      overlayClassName="room-night-dialog-overlay"
      contentClassName="room-night-dialog ll-guide-dialog"
    >
      <div className="rounded-[1.15rem] bg-[#f3ead7] px-5 py-6 text-[#2b2118] shadow-[0_18px_40px_rgba(0,0,0,0.45)]">
        <h2 id="ll-guide-title" className="sr-only">
          คู่มือการ์ด Love Letter
        </h2>
        <ol className="m-0 flex list-none flex-col gap-3 p-0">
          {GUIDE_ROLES_HIGH_TO_LOW.map((role) => {
            const rank = loveLetterRank(role);
            const count = LOVE_LETTER_CLASSIC_COUNTS[role];
            return (
              <li key={role} className="text-[0.95rem] leading-snug">
                <span className="font-semibold">
                  {rank}–{ROLE_NAME[role]} (x{count}):
                </span>{' '}
                {ROLE_GUIDE_TH[role]}
              </li>
            );
          })}
        </ol>
        <div className="mt-5 flex justify-end">
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            ปิด
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
