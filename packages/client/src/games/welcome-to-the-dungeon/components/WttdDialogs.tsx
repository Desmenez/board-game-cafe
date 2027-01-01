import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import {
  WTTD_ALL_MONSTER_POWERS,
  WTTD_DUNGEON_LOSSES_TO_ELIMINATE,
  type WttdEquipmentId,
  type WttdHeroClass,
  type WttdMonsterPower,
} from 'shared';
import { GameCard, GameDialog } from '../../../components/game-kit';
import { Button } from '../../../components/ui';
import {
  WTTD_HERO_TITLE,
  WTTD_MONSTER_WEAKNESS_HELP,
  wttdArt,
  wttdEqLabel,
  wttdMonsterUrl,
} from '../wttdView';

/** Keeps the last thing shown, so a dialog does not go blank while it closes. */
function useLastShown<T>(value: T | null): T | null {
  const [last, setLast] = useState(value);
  if (value != null && value !== last) setLast(value);
  return value ?? last;
}

/** One equipment card, large. */
export function WttdEquipmentDialog({
  id,
  onClose,
}: {
  id: WttdEquipmentId | null;
  onClose: () => void;
}) {
  const open = id != null;
  id = useLastShown(id);
  return (
    <GameDialog
      open={open}
      onClose={onClose}
      title={id ? wttdEqLabel(id) : ''}
      actions={
        <Button variant="secondary" onClick={onClose}>
          ปิด
        </Button>
      }
    >
      {id ? <img className="wd-zoom" src={wttdArt.equipment[id]} alt={wttdEqLabel(id)} /> : null}
    </GameDialog>
  );
}

/** One monster card, large, with how weaknesses work. */
export function WttdMonsterDialog({
  power,
  onClose,
  onOpenGuide,
}: {
  power: WttdMonsterPower | null;
  onClose: () => void;
  onOpenGuide: () => void;
}) {
  const open = power != null;
  power = useLastShown(power);
  return (
    <GameDialog
      open={open}
      onClose={onClose}
      title={power != null ? `มอนสเตอร์ พลัง ${power}` : ''}
      description={WTTD_MONSTER_WEAKNESS_HELP}
      actions={
        <>
          <Button variant="secondary" onClick={onOpenGuide}>
            <BookOpen size={17} aria-hidden />
            ไกด์มอนสเตอร์เต็มจอ
          </Button>
          <Button variant="secondary" onClick={onClose}>
            ปิด
          </Button>
        </>
      }
    >
      {power != null ? <img className="wd-zoom" src={wttdMonsterUrl(power)} alt="" /> : null}
    </GameDialog>
  );
}

/** The monster reference sheet and the rules in three lines. */
export function WttdGuideDialog({
  open,
  trophiesToWin,
  onClose,
}: {
  open: boolean;
  trophiesToWin: number;
  onClose: () => void;
}) {
  return (
    <GameDialog
      open={open}
      onClose={onClose}
      title="ไกด์พลังมอนสเตอร์"
      size="lg"
      actions={
        <Button variant="secondary" onClick={onClose}>
          ปิด
        </Button>
      }
    >
      <img className="wd-guide__sheet" src={wttdArt.aide} alt="ตารางอธิบายพลังมอนสเตอร์" />
      <p className="wd-guide__lead">
        อ่านค่าพลังจากภาพด้านบน — ในสำรับมีพลัง <strong>1–7</strong> และ <strong>9</strong> (ไม่มี
        พลัง 8)
      </p>
      <ul className="wd-guide__list">
        <li>
          <strong>ประมูล:</strong> จั่วมอนแล้วใส่กองหรือทิ้ง ถ้าทิ้งต้องเลือกเอาอุปกรณ์ออกจากเกม
        </li>
        <li>
          <strong>ดันเจี้ยน:</strong> เปิดมอนทีละใบ — รับดาเมจเท่าพลัง
          หรือใช้อุปกรณ์ที่สัญลักษณ์ตรงแพ้ทางเพื่อผ่านโดยไม่เสีย HP (การ์ดไม่ถูกทิ้ง)
        </li>
        <li>
          <strong>ชนะเกม:</strong> เก็บถ้วยชัยครบ {trophiesToWin} ชิ้น · แพ้ในดันเจี้ยน{' '}
          {WTTD_DUNGEON_LOSSES_TO_ELIMINATE} ครั้ง = ออกจากเกม
        </li>
      </ul>
    </GameDialog>
  );
}

/** Before entering with a vorpal blade: name the monster it will slay. */
export function WttdVorpalDialog({
  open,
  selected,
  onSelect,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  selected: WttdMonsterPower | null;
  onSelect: (power: WttdMonsterPower | null) => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <GameDialog
      open={open}
      onClose={onCancel}
      title="เลือกมอนสเตอร์เป้าหมายที่จะกำจัดเมื่อพบ"
      description="กดการ์ดมอนเพื่อเลือก (ขึ้นขอบไฮไลต์) จากนั้นกด «เข้าสู่ดันเจี้ยน» — ระบบจะบันทึกเป้าวอร์ปัลและเริ่มรอบพร้อมกัน"
      size="lg"
      actions={
        <>
          <Button variant="secondary" onClick={onCancel}>
            ยกเลิก
          </Button>
          <Button disabled={selected == null} onClick={onConfirm}>
            เข้าสู่ดันเจี้ยน
          </Button>
        </>
      }
    >
      <div className="wd-vorpal">
        {WTTD_ALL_MONSTER_POWERS.map((power) => (
          <GameCard
            key={power}
            className="wd-card wd-vorpal__card"
            src={wttdMonsterUrl(power)}
            label={`พลัง ${power}`}
            selected={selected === power}
            onClick={() => onSelect(selected === power ? null : power)}
          />
        ))}
      </div>
    </GameDialog>
  );
}

export type WttdRoundOutcome = {
  survived: boolean;
  explorerName: string;
  heroClass: WttdHeroClass;
  seq: number;
};

/** How the dungeon run that just ended went. */
export function WttdOutcomeDialog({
  outcome,
  onClose,
}: {
  outcome: WttdRoundOutcome | null;
  onClose: () => void;
}) {
  const open = outcome != null;
  outcome = useLastShown(outcome);
  return (
    <GameDialog
      open={open}
      onClose={onClose}
      title={outcome?.survived ? 'รอดดันเจี้ยน!' : 'ล้มเหลวในดันเจี้ยน'}
      className={outcome?.survived ? 'wd-outcome wd-outcome--win' : 'wd-outcome'}
      description={
        outcome ? (
          outcome.survived ? (
            <>
              <strong>{outcome.explorerName}</strong> ผ่านกองมอนสเตอร์ครบ — เก็บถ้วยชัย 1 ชิ้น
            </>
          ) : (
            <>
              <strong>{outcome.explorerName}</strong> ไม่รอดในรอบนี้ — บันทึกการแพ้ในดันเจี้ยน 1
              ครั้ง
            </>
          )
        ) : undefined
      }
      actions={<Button onClick={onClose}>ตกลง</Button>}
    >
      {outcome ? (
        <GameCard
          className="wd-card wd-outcome__hero"
          src={wttdArt.heroes[outcome.heroClass]}
          label={`การ์ดฮีโร่ ${WTTD_HERO_TITLE[outcome.heroClass]}`}
        />
      ) : null}
    </GameDialog>
  );
}
