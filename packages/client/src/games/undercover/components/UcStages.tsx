import type { ReactNode } from 'react';
import type { UndercoverPlayerView, UndercoverPublicPlayer } from 'shared';
import { Input } from '../../../components/ui';
import { UcPlayerBadge } from './UcPlayerBadge';

function Stage({
  title,
  lead,
  children,
}: {
  title: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="uc-stage">
      <h2 className="uc-stage__title">{title}</h2>
      {lead != null ? <p className="uc-stage__lead">{lead}</p> : null}
      {children}
    </section>
  );
}

/** The viewer's secret word, or the blank card. Never says which role holds it. */
export function UcWordCard({ word }: { word: string | undefined }) {
  const hasWord = word != null && word.length > 0;
  return (
    <div className="uc-word" data-blank={!hasWord}>
      <p className="uc-word__label">คำของคุณ</p>
      {hasWord ? (
        <p className="uc-word__word">{word}</p>
      ) : (
        <p className="uc-word__empty">การ์ดว่าง — ไม่มีคำบนการ์ด</p>
      )}
    </div>
  );
}

export function UcRoleRevealStage({ view }: { view: UndercoverPlayerView }) {
  const word = view.you.secretWord;
  const hasWord = word != null && word.length > 0;
  return (
    <Stage title="เปิดดูคำของคุณ" lead={`หมวด: ${view.categoryLabel}`}>
      <UcWordCard word={word} />
      <p className="uc-stage__note">
        {hasWord ? 'จำคำนี้ไว้ — ให้คำใบ้โดยไม่พูดคำตรงๆ' : 'ฟังคำใบ้ของคนอื่นแล้วแสดงท่าว่ารู้คำ'}
      </p>
    </Stage>
  );
}

export function UcClueStage({ view, myId }: { view: UndercoverPlayerView; myId: string }) {
  const { clueTurn } = view;
  return (
    <Stage
      title={`รอบคำใบ้ ${clueTurn.clueRoundNo}/${clueTurn.maxClueRounds}`}
      lead="พูดคำใบ้นอกแอป (ห้ามพูดคำตรงๆ) แล้วกดเสร็จเมื่อจบ"
    >
      <div className="uc-speaker">
        <span className="uc-speaker__label">ถึงตา</span>
        {clueTurn.currentPlayerId != null ? (
          <UcPlayerBadge
            playerId={clueTurn.currentPlayerId}
            name={clueTurn.currentPlayerName ?? '—'}
            size={72}
            isMe={clueTurn.currentPlayerId === myId}
          />
        ) : (
          <span className="uc-speaker__none">—</span>
        )}
        <span className="uc-speaker__order">
          คนที่ {clueTurn.index}/{clueTurn.total}
        </span>
      </div>
    </Stage>
  );
}

export function UcDiscussionStage({
  players,
  myId,
}: {
  players: UndercoverPublicPlayer[];
  myId: string;
}) {
  const active = players.filter((p) => !p.eliminated);
  return (
    <Stage title="อภิปราย" lead="พูดคุยหาคนที่น่าสงสัย — ไม่แสดงบทบาทหรือคำลับ">
      <ul className="uc-people" aria-label="ผู้เล่นที่ยังอยู่ในเกม">
        {active.map((p) => (
          <li key={p.id} className="uc-people__item">
            <UcPlayerBadge playerId={p.id} name={p.name} size={48} isMe={p.id === myId} />
          </li>
        ))}
      </ul>
    </Stage>
  );
}

export function UcVoteStage({
  view,
  myId,
  selected,
  onSelect,
}: {
  view: UndercoverPlayerView;
  myId: string;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const isTieBreak = view.phase === 'tie_break_vote';
  const active = view.players.filter((p) => !p.eliminated && p.id !== myId);
  const targets = isTieBreak
    ? active.filter((p) => view.tieBreakCandidates.some((c) => c.id === p.id))
    : active;
  const canVote = !view.yourVoteSubmitted && !view.you.eliminated;

  return (
    <Stage
      title={isTieBreak ? 'โหวตซ้ำ (เสมอ)' : 'โหวตลับ'}
      lead={
        isTieBreak
          ? 'เลือกคนที่จะคัดออก (ห้ามโหวตตัวเอง) — โหวตได้เฉพาะผู้ที่คะแนนเท่ากัน'
          : 'เลือกคนที่จะคัดออก (ห้ามโหวตตัวเอง)'
      }
    >
      {view.yourVoteSubmitted ? (
        <p className="uc-stage__note uc-stage__note--strong">คุณโหวตแล้ว — รอผู้เล่นคนอื่น…</p>
      ) : targets.length === 0 ? (
        <p className="uc-stage__note">ไม่มีเป้าหมายให้เลือก</p>
      ) : (
        <ul className="uc-people" aria-label="เลือกคนที่จะคัดออก">
          {targets.map((p) => (
            <li key={p.id} className="uc-people__item">
              <button
                type="button"
                className="uc-target"
                aria-pressed={selected === p.id}
                disabled={!canVote}
                onClick={() => onSelect(p.id)}
              >
                <UcPlayerBadge playerId={p.id} name={p.name} size={48} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Stage>
  );
}

export function UcEliminationStage({ view, myId }: { view: UndercoverPlayerView; myId: string }) {
  const reveal = view.eliminationReveal;
  if (!reveal) {
    return <Stage title="ผลการคัดออก" lead="กำลังสรุปผล…" />;
  }
  return (
    <Stage title="ผลการคัดออก">
      <div className="uc-out">
        <UcPlayerBadge
          playerId={reveal.playerId}
          name={reveal.playerName}
          size={72}
          isMe={reveal.playerId === myId}
        />
        <p className="uc-out__message">ถูกคัดออกจากเกม</p>
      </div>
    </Stage>
  );
}

export function UcMrWhiteGuessStage({
  prompt,
  text,
  onChange,
  onSubmit,
}: {
  /** True for the player who has to guess. */
  prompt: boolean;
  text: string;
  onChange: (text: string) => void;
  onSubmit: () => void;
}) {
  if (!prompt) {
    return <Stage title="ทายคำลับ" lead="รอคนที่ถูกคัดออกทายคำ…" />;
  }
  return (
    <Stage title="ทายคำลับของคนธรรมดา" lead="ทายถูกชนะทันที!">
      <div className="uc-guess">
        <Input
          label="คำตอบ"
          value={text}
          onChange={(e) => onChange(e.target.value)}
          placeholder="พิมพ์คำภาษาไทย"
          autoComplete="off"
          onKeyDown={(e) => {
            if (e.key === 'Enter') onSubmit();
          }}
        />
      </div>
    </Stage>
  );
}
