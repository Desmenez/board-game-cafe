import { Check, Lock } from 'lucide-react';
import type {
  InsiderAction,
  InsiderMasterAnswer,
  InsiderPhase,
  InsiderPlayerView,
  InsiderRole,
} from 'shared';
import { Button } from '../../../components/ui';
import { ANSWER_LABEL, ROLE_REVEAL_META, insiderRoleCardUrl } from '../lib/roleMeta';

/** Your own role card, before the game starts. */
export function InsiderRoleStage({ role }: { role: InsiderRole }) {
  const meta = ROLE_REVEAL_META[role];
  return (
    <div className="ins-role" data-tone={meta.tone}>
      <img
        className="ins-role__card"
        src={insiderRoleCardUrl(role)}
        alt={meta.title}
        draggable={false}
      />
      <div className="ins-role__text">
        <p className="ins-label">บทบาทของคุณ</p>
        <h2 className="ins-role__title">{meta.title}</h2>
        <p className="ins-role__side">{meta.affiliation}</p>
        <p className="ins-role__hint">{meta.hint}</p>
      </div>
    </div>
  );
}

/** The word, kept on screen for the two players who know it. */
export function InsiderSecretMemory({
  secretWord,
  categoryLabel,
}: {
  secretWord: string;
  categoryLabel?: string;
}) {
  return (
    <div className="ins-memory" aria-label="อ้างอิงคำลับ (กันลืม)">
      <span className="ins-label">
        คำลับของรอบนี้{categoryLabel != null ? ` · หมวด: ${categoryLabel}` : ''}
      </span>
      <span className="ins-memory__word" lang="th">
        {secretWord}
      </span>
    </div>
  );
}

type ReadProps = {
  phase: Extract<InsiderPhase, 'master_reads' | 'insider_reads'>;
  masterName: string;
  isMaster: boolean;
  isInsider: boolean;
  categoryLabel?: string;
  secretWord?: string;
};

/** Master reads the word, then the Insider does; everyone else waits. */
export function InsiderReadStage({
  phase,
  masterName,
  isMaster,
  isInsider,
  categoryLabel,
  secretWord,
}: ReadProps) {
  const showWord = secretWord != null && secretWord.length > 0;
  const step1Done = phase === 'insider_reads';

  return (
    <section className="ins-read" aria-labelledby="ins-read-title">
      <h2 id="ins-read-title" className="ins-heading">
        รอบอ่านคำลับ
      </h2>

      <ol className="ins-steps" aria-label="ลำดับการอ่านคำลับ">
        <li className="ins-step" data-state={step1Done ? 'done' : 'active'}>
          <span className="ins-step__no" aria-hidden>
            {step1Done ? <Check size={16} strokeWidth={2.5} /> : '1'}
          </span>
          <span>
            Master — อ่านคำลับ <small>{masterName}</small>
          </span>
        </li>
        <li className="ins-step" data-state={step1Done ? 'active' : 'todo'}>
          <span className="ins-step__no" aria-hidden>
            2
          </span>
          <span>Insider — อ่านคำลับ</span>
        </li>
      </ol>

      <div className="ins-word" data-lit={showWord}>
        {showWord ? (
          <>
            <p className="ins-label">
              {categoryLabel != null ? `หมวด: ${categoryLabel} · ` : ''}Master: {masterName}
            </p>
            <p className="ins-word__text" lang="th">
              {secretWord}
            </p>
            {phase === 'insider_reads' && isMaster && !isInsider ? (
              <p className="ins-word__note">
                คุณอ่านคำแล้ว — ยังแสดงคำนี้ให้ดูกันลืม จนกว่า Insider จะกดยืนยัน
              </p>
            ) : null}
          </>
        ) : (
          <>
            <Lock className="ins-word__lock" aria-hidden />
            <p className="ins-word__locked">ยังไม่ใช่ตาคุณ</p>
            <p className="ins-word__note">
              {phase === 'master_reads' ? (
                <>
                  รอ <strong>{masterName}</strong> ฝ่าย Master อ่านก่อน — ถ้าคุณเป็น Insider
                  จะเห็นคำนี้ในขั้นถัดไป
                </>
              ) : (
                'บทบาทนี้ไม่อ่านคำลับ — กรุณาไม่แอบมอง'
              )}
            </p>
          </>
        )}
      </div>
    </section>
  );
}

/** Every question and the Master's answer, newest first. */
export function InsiderQuestionFeed({
  questionLog,
  isMaster,
  send,
}: {
  questionLog: InsiderPlayerView['questionLog'];
  isMaster: boolean;
  send: (a: InsiderAction) => void;
}) {
  if (questionLog.length === 0) {
    return (
      <p className="ins-empty">
        {isMaster ? 'ยังไม่มีคำถาม — รอผู้เล่นถาม' : 'ยังไม่มีคำถาม — ลองพิมพ์เพื่อเริ่ม'}
      </p>
    );
  }
  return (
    <ul className="ins-feed" aria-label="คำถามและคำตอบ">
      {[...questionLog].reverse().map((q) => (
        <li key={q.id} className="ins-q" data-open={q.answer == null}>
          <div className="ins-q__top">
            <span className="ins-q__from">{q.askerName}</span>
            {q.answer != null ? (
              <span className="ins-q__answer" data-ans={q.answer}>
                {ANSWER_LABEL[q.answer]}
              </span>
            ) : !isMaster ? (
              <span className="ins-q__pending">รอ Master ตอบ…</span>
            ) : null}
          </div>
          <p className="ins-q__text">&ldquo;{q.text}&rdquo;</p>
          {q.answer == null && isMaster ? (
            <div className="ins-q__btns" role="group" aria-label={`ตอบคำถามของ ${q.askerName}`}>
              {(Object.keys(ANSWER_LABEL) as InsiderMasterAnswer[]).map((a) => (
                <Button
                  key={a}
                  type="button"
                  size="sm"
                  variant={a === 'correct' ? 'primary' : 'secondary'}
                  onClick={() => send({ type: 'master_answer', questionId: q.id, answer: a })}
                >
                  {ANSWER_LABEL[a]}
                </Button>
              ))}
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** Discussion: pick who you think the Insider is. Picks are public before they are locked. */
export function InsiderVoteStage({
  gameState: gs,
  myId,
  canVote,
  send,
}: {
  gameState: InsiderPlayerView;
  myId: string;
  canVote: boolean;
  send: (a: InsiderAction) => void;
}) {
  const myDraft = gs.discussionDraftVotes?.[myId];
  const aimedAt = (id: string) =>
    gs.players.filter((p) => (gs.finalVotes[p.id] ?? gs.discussionDraftVotes?.[p.id]) === id);

  return (
    <section className="ins-vote" aria-label="อภิปรายและโหวตจับ Insider">
      <p className="ins-vote__intro">
        คำที่ถูกต้องถูกพบโดย <strong>{gs.solverName ?? '—'}</strong> — เลือกว่าใครน่าจะเป็น Insider
        แล้วกดยืนยัน ทุกคนเห็นการเลือกแบบเรียลไทม์
      </p>
      <div className="ins-targets">
        {gs.players.map((p) => {
          const isMasterSeat = p.id === gs.masterId;
          const mine = p.id === myId;
          const voters = aimedAt(p.id);
          return (
            <button
              key={p.id}
              type="button"
              className="ins-target"
              aria-pressed={myDraft === p.id}
              disabled={!canVote || mine || isMasterSeat}
              title={isMasterSeat ? 'โหวต Master เป็นผู้รู้ไม่ได้' : undefined}
              onClick={() => send({ type: 'discussion_pick', targetId: p.id })}
            >
              <span className="ins-target__name">
                {p.name}
                {mine ? <small> (คุณ)</small> : isMasterSeat ? <small> Master</small> : null}
              </span>
              <span className="ins-target__votes">
                {voters.length === 0
                  ? '—'
                  : voters.map((v) => (
                      <span
                        key={v.id}
                        className="ins-chip"
                        data-locked={gs.finalVotes[v.id] != null}
                        title={gs.finalVotes[v.id] != null ? 'ยืนยันแล้ว' : 'รอยืนยัน'}
                      >
                        {v.name}
                      </span>
                    ))}
              </span>
            </button>
          );
        })}
      </div>
      <p className="ins-vote__note">
        ป้ายชื่อทึบ = ยืนยันแล้ว · เส้นประ = รอยืนยัน · โหวตตัวเองและ Master ไม่ได้ (Master ไม่ใช่
        Insider)
      </p>
    </section>
  );
}
