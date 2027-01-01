import { useMemo, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, Minus, Plus } from 'lucide-react';
import {
  ActionBar,
  CountdownChip,
  EventFeed,
  GameCard,
  GameDialog,
  GameTable,
  GameTopBar,
  Notice,
  Piece,
  SeatList,
  Sheet,
  Standings,
  TurnBanner,
  TurnSteps,
  type GameEvent,
} from '../components/game-kit';
import type { RosterSeat } from '../components/player-roster';
import { Button, Dice } from '../components/ui';
import './game-kit-demo.css';

const MY_ID = 'p1';

const SEATS: RosterSeat[] = [
  { id: 'p1', name: 'มายด์', active: true, status: 'กำลังเล่น · 2 ใบ', trailing: 2 },
  {
    id: 'p2',
    name: 'ต้นกล้า',
    status: 'รอ · 1 ใบ',
    trailing: 1,
    equippedNameplateId: 'gold',
    equippedChipId: 'chip-gold',
  },
  { id: 'p3', name: 'ภูมิ', status: 'รอ · 1 ใบ', trailing: 4 },
  { id: 'p4', name: 'ฝ้าย', muted: true, mutedLabel: 'ออกจากรอบนี้', trailing: 0 },
];

const EVENTS: GameEvent[] = [
  { id: 'e4', tag: '3.4', text: 'ภูมิเล่นสาวใช้ ป้องกันตัวถึงตาถัดไป' },
  { id: 'e3', tag: '3.3', text: 'ต้นกล้าทายการ์ดของภูมิผิด' },
  { id: 'e2', tag: '3.2', text: 'ฝ้ายออกจากรอบนี้' },
  { id: 'e1', tag: '3.1', text: 'เริ่มรอบที่ 3' },
];

const HAND = [
  { id: 'c1', rank: '1', name: 'ทหารยาม' },
  { id: 'c2', rank: '5', name: 'เจ้าชาย' },
];

function CardFace({ rank, name }: { rank: string; name: string }) {
  return (
    <span className="gkd-face">
      <span className="gkd-face__rank">{rank}</span>
      <span className="gkd-face__name">{name}</span>
    </span>
  );
}

function Specimen({ name, use, children }: { name: string; use: string; children: ReactNode }) {
  return (
    <section className="gkd-specimen">
      <header>
        <h2>{name}</h2>
        <p>{use}</p>
      </header>
      {children}
    </section>
  );
}

function TableView({ cards }: { cards: boolean }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [zoom, setZoom] = useState(1);
  const endsAt = useMemo(() => Date.now() + 65_000, []);

  return (
    <GameTable
      topBar={
        <GameTopBar
          title={cards ? 'Love Letter' : 'Quoridor'}
          meta="ห้อง K7QD · รอบ 3"
          turn={
            <TurnBanner tone="you" endsAtMs={endsAt}>
              {cards ? 'ตาของคุณ — เล่นการ์ด 1 ใบ' : 'ตาของคุณ — เดินหรือวางกำแพง'}
            </TurnBanner>
          }
          steps={
            <TurnSteps
              current="act"
              steps={[
                { id: 'draw', label: 'จั่ว' },
                {
                  id: 'act',
                  label: 'เล่น',
                  pips: { filled: 2, total: 3 },
                  pipsLabel: 'เหลือ 2 ครั้ง',
                },
                { id: 'end', label: 'จบตา' },
              ]}
            />
          }
          actions={
            <Button variant="secondary" size="sm" aria-label="กติกา">
              <BookOpen size={16} aria-hidden />
            </Button>
          }
          onRestart={() => {}}
          onLeave={() => setConfirm(true)}
        />
      }
      seats={<SeatList seats={SEATS} myId={MY_ID} />}
      side={<EventFeed events={EVENTS} />}
      actions={
        cards ? (
          <ActionBar hint={selected ? 'กดเล่นเพื่อยืนยัน' : 'เลือกการ์ด 1 ใบจากมือ'}>
            <Button variant="secondary" size="lg" onClick={() => setSelected(null)}>
              ยกเลิก
            </Button>
            <Button size="lg" disabled={!selected}>
              เล่นการ์ด
            </Button>
          </ActionBar>
        ) : (
          <ActionBar hint="แตะช่องเพื่อเดิน หรือเลือกวางกำแพง">
            <Button variant="secondary" size="lg">
              วางกำแพง
            </Button>
            <Button size="lg">ยืนยันการเดิน</Button>
          </ActionBar>
        )
      }
      dock={
        cards ? (
          <div className="gkd-hand" aria-label="การ์ดในมือ">
            {HAND.map((card) => (
              <GameCard
                key={card.id}
                size="lg"
                label={`${card.name} ${card.rank}`}
                selected={selected === card.id}
                onClick={() => setSelected(selected === card.id ? null : card.id)}
              >
                <CardFace rank={card.rank} name={card.name} />
              </GameCard>
            ))}
          </div>
        ) : (
          <div className="gkd-tray" aria-label="ชิ้นส่วนของคุณ">
            <Piece color="var(--color-pear)" label="หมากของคุณ" />
            <span className="gkd-tray__label">กำแพงเหลือ</span>
            <Piece shape="block" color="oklch(60% 0.07 60)" label="กำแพง 8 ชิ้น">
              8
            </Piece>
          </div>
        )
      }
    >
      {cards ? (
        <div className="gkd-felt">
          <div className="gkd-pile">
            <GameCard label="กองจั่ว" hiddenLabel="กองจั่ว 9 ใบ" faceDown size="lg" />
            <span>กองจั่ว · 9</span>
          </div>
          <div className="gkd-pile">
            <GameCard label="สาวใช้ 4" size="lg">
              <CardFace rank="4" name="สาวใช้" />
            </GameCard>
            <span>เล่นล่าสุด</span>
          </div>
        </div>
      ) : (
        <div className="gkd-board-wrap">
          <div className="gkd-board" style={{ width: `min(100%, ${22 * zoom}rem)` }}>
            {Array.from({ length: 36 }, (_, i) => (
              <span key={i} className="gkd-board__cell">
                {i === 3 ? <Piece color="oklch(80% 0.09 200)" size="70%" /> : null}
                {i === 26 ? <Piece color="var(--color-pear)" size="70%" /> : null}
              </span>
            ))}
          </div>
          <div className="gkd-zoom">
            <Button
              variant="secondary"
              size="sm"
              aria-label="ซูมออก"
              onClick={() => setZoom((z) => Math.max(0.75, z - 0.25))}
            >
              <Minus size={16} aria-hidden />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              aria-label="ซูมเข้า"
              onClick={() => setZoom((z) => Math.min(2, z + 0.25))}
            >
              <Plus size={16} aria-hidden />
            </Button>
          </div>
        </div>
      )}
      <GameDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title="ออกจากห้อง?"
        description="เกมจะดำเนินต่อโดยไม่มีคุณ"
        actions={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              อยู่ต่อ
            </Button>
            <Button variant="danger" onClick={() => setConfirm(false)}>
              ออกจากห้อง
            </Button>
          </>
        }
      />
    </GameTable>
  );
}

function Gallery() {
  const [dialog, setDialog] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [target, setTarget] = useState('p2');
  const [flipped, setFlipped] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(true);
  const soon = useMemo(() => Date.now() + 9_000, []);
  const later = useMemo(() => Date.now() + 65_000, []);

  return (
    <div className="app-night-page gkd-page">
      <header className="gkd-head">
        <Link to="/">← หน้าแรก</Link>
        <h1>ชุดชิ้นส่วนมาตรฐานของทุกเกม</h1>
        <p>
          เกมเป็นเจ้าของกติกา ภาพ และกระดาน ส่วนชิ้นส่วนด้านล่างเป็นของแพลตฟอร์ม นำเข้าจาก{' '}
          <code>components/game-kit</code>
        </p>
        <nav className="gkd-links" aria-label="ตัวอย่างทั้งหน้า">
          <Link className="btn btn-primary btn-md" to="/dev/kit?view=cards">
            ดูทั้งโต๊ะ: เกมการ์ด
          </Link>
          <Link className="btn btn-secondary btn-md" to="/dev/kit?view=board">
            ดูทั้งโต๊ะ: เกมกระดาน (ไม่มีการ์ด)
          </Link>
        </nav>
      </header>

      <div className="gkd-grid">
        <Specimen name="TurnBanner" use="ที่เดียวที่บอกว่าใครต้องทำอะไร พร้อมเวลานับถอยหลัง">
          <div className="gkd-stack">
            <TurnBanner tone="you" endsAtMs={later}>
              ตาของคุณ — เล่นการ์ด 1 ใบ
            </TurnBanner>
            <TurnBanner tone="other">ตาของต้นกล้า</TurnBanner>
            <TurnBanner tone="waiting">รอผู้เล่นอื่น 3 / 5</TurnBanner>
          </div>
        </Specimen>

        <Specimen
          name="CountdownChip"
          use="หน้าตาเดียวของเวลานับถอยหลัง เปลี่ยนสีเมื่อเหลือน้อยกว่า 10 วินาที"
        >
          <div className="gkd-row">
            <CountdownChip endsAtMs={later} />
            <CountdownChip endsAtMs={soon} />
          </div>
        </Specimen>

        <Specimen name="ActionBar" use="ปุ่มของตานี้ ปุ่มหลักมีได้ปุ่มเดียวและอยู่ท้ายสุด">
          <ActionBar hint="เลือกการ์ดแล้วกดเล่น">
            <Button variant="secondary" size="lg">
              ข้าม
            </Button>
            <Button size="lg">เล่นการ์ด</Button>
          </ActionBar>
          <ActionBar hint="ยังไม่ถึงตาของคุณ">
            <Button size="lg" disabled>
              เล่นการ์ด
            </Button>
          </ActionBar>
          <ActionBar
            inline
            steady
            tray={
              <>
                <span>จะหยิบ</span>
                <Piece size="2rem" label="ชิ้นที่เลือก 1" />
                <Piece size="2rem" shape="block" label="ชิ้นที่เลือก 2" />
              </>
            }
          >
            <Button variant="secondary" size="lg">
              ล้าง
            </Button>
            <Button size="lg">ยืนยัน 2 ชิ้น</Button>
          </ActionBar>
          <ActionBar inline steady hint="รอผู้เล่นอื่น — แถบนี้สูงเท่าเดิมแม้ไม่มีปุ่ม" />
        </Specimen>

        <Specimen
          name="SeatList"
          use="ผู้เล่นที่โต๊ะ ใช้ข้อมูล RosterSeat ชุดเดียวกับที่ทุกเกมสร้างอยู่แล้ว"
        >
          <SeatList seats={SEATS} myId={MY_ID} layout="rail" />
          <SeatList seats={SEATS} myId={MY_ID} layout="strip" />
        </Specimen>

        <Specimen name="EventFeed" use="เหตุการณ์ล่าสุด แบบบรรทัดเดียวและแบบบันทึกย้อนหลัง">
          <EventFeed events={EVENTS} variant="latest" />
          <EventFeed events={EVENTS} />
        </Specimen>

        <Specimen name="Standings" use="อันดับตอนจบรอบและจบเกม">
          <Standings
            rows={[
              { id: 'p3', playerId: 'p3', name: 'ภูมิ', value: 4, detail: 'ชนะ 2 รอบติด' },
              { id: 'p1', playerId: 'p1', name: 'มายด์', value: 2, isMe: true },
              {
                id: 'p2',
                playerId: 'p2',
                name: 'ต้นกล้า',
                value: 1,
                rank: 3,
                equippedNameplateId: 'gold',
                equippedChipId: 'chip-gold',
              },
              { id: 'p4', playerId: 'p4', name: 'ฝ้าย', value: 1, rank: 3 },
            ]}
          />
          <Standings
            ariaLabel="อันดับทีม"
            rows={[
              { id: 'red', name: 'ทีมแดง', value: 9 },
              { id: 'blue', name: 'ทีมน้ำเงิน', value: 7 },
            ]}
          />
        </Specimen>

        <Specimen name="GameCard" use="หน้า หลัง พลิก เลือก และใช้ไม่ได้ เฉพาะเกมที่มีการ์ด">
          <div className="gkd-row gkd-row--end">
            <GameCard label="เจ้าชาย 5">
              <CardFace rank="5" name="เจ้าชาย" />
            </GameCard>
            <GameCard label="การ์ด" faceDown />
            <GameCard label="ทหารยาม 1" selected onClick={() => {}}>
              <CardFace rank="1" name="ทหารยาม" />
            </GameCard>
            <GameCard label="เคาน์เตส 7" disabled onClick={() => {}}>
              <CardFace rank="7" name="เคาน์เตส" />
            </GameCard>
            <GameCard label="บารอน 3" faceDown={flipped} onClick={() => setFlipped((v) => !v)}>
              <CardFace rank="3" name="บารอน" />
            </GameCard>
            <GameCard label="นักบวช 2" size="sm">
              <CardFace rank="2" name="นักบวช" />
            </GameCard>
          </div>
          <p className="gkd-note">ใบที่ห้าแตะเพื่อพลิก</p>
        </Specimen>

        <Specimen
          name="Piece"
          use="โทเคนและชิ้นไม้ของเกมที่ไม่มีการ์ด ลูกเต๋าใช้ Dice ที่มีอยู่แล้ว"
        >
          <div className="gkd-row">
            <Piece label="โทเคน" />
            <Piece color="oklch(80% 0.09 200)" label="เหรียญ 3">
              3
            </Piece>
            <Piece shape="block" color="oklch(60% 0.07 60)" label="ชิ้นไม้" />
            <Piece shape="block" color="oklch(70% 0.12 145)" size="2rem" label="ลูกบาศก์" />
            <Dice value={5} />
          </div>
        </Specimen>

        <Specimen name="Notice" use="แจ้งสิ่งที่มองไม่เห็นบนโต๊ะ หรือการกระทำที่ถูกปฏิเสธ">
          <Notice>ภูมิจั่วการ์ด 2 ใบ</Notice>
          {noticeOpen ? (
            <Notice tone="error" onDismiss={() => setNoticeOpen(false)}>
              เล่นการ์ดนี้ไม่ได้ในตานี้
            </Notice>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => setNoticeOpen(true)}>
              แสดงข้อผิดพลาดอีกครั้ง
            </Button>
          )}
          <Notice tone="success">บันทึกผลเกมแล้ว</Notice>
        </Specimen>

        <Specimen
          name="GameDialog · Sheet"
          use="กล่องยืนยันและกล่องเลือก กับแผ่นล่างสำหรับมือถือ ปิดด้วย Esc ได้"
        >
          <div className="gkd-row">
            <Button variant="secondary" onClick={() => setDialog(true)}>
              เปิดกล่องเลือกเป้าหมาย
            </Button>
            <Button variant="secondary" onClick={() => setSheet(true)}>
              เปิดแผ่นล่าง
            </Button>
          </div>
        </Specimen>
      </div>

      <GameDialog
        open={dialog}
        onClose={() => setDialog(false)}
        title="ทายการ์ดของใคร?"
        description="เลือกผู้เล่น 1 คน"
        actions={
          <>
            <Button variant="secondary" onClick={() => setDialog(false)}>
              ยกเลิก
            </Button>
            <Button onClick={() => setDialog(false)}>ยืนยัน</Button>
          </>
        }
      >
        <SeatList
          layout="rail"
          myId={MY_ID}
          seats={SEATS.filter((seat) => seat.id !== MY_ID && !seat.muted).map((seat) => ({
            ...seat,
            active: seat.id === target,
            onClick: () => setTarget(seat.id),
          }))}
        />
      </GameDialog>
      <Sheet open={sheet} onClose={() => setSheet(false)} title="บันทึก">
        <EventFeed events={EVENTS} />
      </Sheet>
    </div>
  );
}

export function GameKitDemoPage() {
  const [params] = useSearchParams();
  const view = params.get('view');
  if (view === 'cards') return <TableView cards />;
  if (view === 'board') return <TableView cards={false} />;
  return <Gallery />;
}
