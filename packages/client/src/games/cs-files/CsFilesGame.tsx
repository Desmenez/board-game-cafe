import { IdCard, Moon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { CsFilesAction, CsFilesPlayerView } from 'shared';
import { CS_FILES_ROLE_LABEL_TH } from 'shared';
import {
  ActionBar,
  GameDialog,
  GameTable,
  GameTopBar,
  TurnBanner,
  fly,
  seatAnchor,
  useFlightsOnChange,
  type TurnBannerTone,
  TurnSteps,
} from '../../components/game-kit';
import { PlayerAvatar } from '../../components/player-avatar';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { CsFilesAttempt, CsFilesCaseLog } from './components/CsFilesCaseLog';
import { CsFilesCardFace } from './components/CsFilesCard';
import { CsFilesCompositionStage } from './components/CsFilesCompositionStage';
import { CsFilesGameOver } from './components/CsFilesGameOver';
import { CsFilesRoleReveal } from './components/CsFilesRoleReveal';
import { CsFilesScene } from './components/CsFilesScene';
import { CsFilesSeats } from './components/CsFilesSeats';
import { CsFilesSuspects, type CsFilesPicking } from './components/CsFilesSuspects';
import { CsFilesWitnessHunt } from './components/CsFilesWitnessHunt';
import { csFilesBadgeAnchor, csFilesSuspectAnchor } from './lib/csFilesAnchors';
import {
  CS_FILES_MAX_ROUNDS,
  EMPTY_PICK,
  findCsFilesCard,
  pickCard,
  type CsFilesPick,
} from './lib/csFilesCards';
import { buildCsFilesSeats } from './lib/csFilesSeats';
import { CS_FILES_BADGE_URL, ROLE_REVEAL_META, csFilesRoleCardUrl } from './lib/roleMeta';
import './cs-files.css';

interface Props {
  gameState: CsFilesPlayerView;
  myId: string;
  sendAction: (a: CsFilesAction) => void;
  onLeave: () => void;
  onRestart?: () => void;
}

const BADGE_FLY_MS = 1300;

/** An accusation: the accuser's badge is thrown onto the accused's board. */
function csFilesFlights(
  prev: CsFilesPlayerView,
  next: CsFilesPlayerView,
  onLand: (attempts: number) => void,
) {
  const before = prev.solveHistory?.length ?? 0;
  const history = next.solveHistory ?? [];
  if (history.length <= before) return;
  const attempt = history[history.length - 1]!;
  const landed = () => onLand(history.length);
  const flew = fly({
    node: <img className="csf-fly-badge" src={CS_FILES_BADGE_URL} alt="" />,
    from: [csFilesBadgeAnchor(attempt.playerId), seatAnchor(attempt.playerId)],
    to: csFilesSuspectAnchor(attempt.targetPlayerId),
    size: 'from',
    duration: BADGE_FLY_MS,
    onLand: landed,
  });
  if (!flew) landed();
}

/** The pair a solving player has picked so far, shown beside the confirm button. */
function PickTray({ gameState: gs, pick }: { gameState: CsFilesPlayerView; pick: CsFilesPick }) {
  const evidence = findCsFilesCard(gs, pick.evidenceId);
  const means = findCsFilesCard(gs, pick.meansId);
  return (
    <div className="csf-tray">
      <span className="csf-tray__slot" data-kind="evidence" data-empty={!evidence || undefined}>
        {evidence ? <CsFilesCardFace card={evidence.card} kind="evidence" /> : 'หลักฐาน'}
      </span>
      <span className="csf-tray__slot" data-kind="means" data-empty={!means || undefined}>
        {means ? <CsFilesCardFace card={means.card} kind="means" /> : 'วิธีฆ่า'}
      </span>
    </div>
  );
}

export function CsFilesGame({ gameState: gs, myId, sendAction, onLeave, onRestart }: Props) {
  const send = sendAction;

  const [roleOpen, setRoleOpen] = useState(false);
  // On a phone the clues start folded to their pinned answers, so the cards are in reach.
  const [sceneFolded, setSceneFolded] = useState(
    () => typeof matchMedia === 'function' && matchMedia('(max-width: 40rem)').matches,
  );
  // The murderer's answer while it is being chosen; the server keeps a copy for the accomplice.
  const [crimePick, setCrimePick] = useState<CsFilesPick>(() => ({
    ownerId: myId,
    evidenceId: gs.crimeDraft?.evidenceCardId ?? null,
    meansId: gs.crimeDraft?.meansCardId ?? null,
  }));
  // An accusation being put together, tied to the round it was started in.
  const [solving, setSolving] = useState<{ round: number; pick: CsFilesPick } | null>(null);
  const [huntPick, setHuntPick] = useState<string | null>(() => gs.witnessHuntDraft ?? null);
  // Accusations made before this screen opened are not announced again.
  const [seenAttempts, setSeenAttempts] = useState(() => gs.solveHistory?.length ?? 0);
  // …and a new one is announced once its badge has landed.
  const [landedAttempts, setLandedAttempts] = useState(() => gs.solveHistory?.length ?? 0);

  const finished = gs.phase === 'game_over' && gs.gameResult != null;
  const inIntro = gs.phase === 'composition' || gs.phase === 'role_reveal';
  const night = gs.phase === 'night_crime';
  const investigating = gs.phase === 'investigation';
  const hunting = gs.phase === 'witness_hunt';
  const sub = investigating ? gs.investigationSubPhase : undefined;
  const round = gs.investigationRound ?? 0;

  const isForensic = gs.myRole === 'forensic';
  const isMurderer = gs.myRole === 'murderer';
  const mySeat = gs.seats.find((seat) => seat.id === myId);
  const nameOf = (id: string | null | undefined) =>
    gs.players.find((player) => player.id === id)?.name ?? '';
  const forensicName = nameOf(gs.forensicId);
  const speakerName = nameOf(gs.currentSpeakerId);

  const isMyTurn = sub === 'presenting' && gs.currentSpeakerId === myId;
  const canSolve = isMyTurn && !isForensic && Boolean(mySeat?.hasBadge);
  const mustSolve = Boolean(gs.mustSolveThisTurn);
  const solvePick = solving && solving.round === round && canSolve ? solving.pick : null;

  const forensicActs = isForensic && (sub === 'placing_pins' || sub === 'replacing_situation');
  const needsMe =
    !finished && ((night && isMurderer) || (hunting && isMurderer) || forensicActs || isMyTurn);

  useYourTurnToast(needsMe, !finished);
  useFlightsOnChange(gs, (prev, next) => csFilesFlights(prev, next, setLandedAttempts));

  // ── Whose move, in a few words ────────────────────────────────────────
  let tone: TurnBannerTone = 'waiting';
  let turnText = 'จบเกม';
  let endsAtMs: number | null = null;
  if (gs.phase === 'composition') {
    turnText = 'ดูบทบาทที่มีในเกมนี้';
  } else if (gs.phase === 'role_reveal') {
    turnText = 'ดูบทบาทของคุณ';
  } else if (night) {
    tone = isMurderer ? 'you' : 'waiting';
    turnText = isMurderer ? 'เลือกหลักฐานและวิธีฆ่า' : 'ช่วงก่อเหตุ — ฆาตกรกำลังเลือก';
  } else if (sub === 'placing_pins' || sub === 'replacing_situation') {
    tone = isForensic ? 'you' : 'other';
    const what = sub === 'placing_pins' ? 'วางหมุด' : 'เปลี่ยนแผ่นสถานการณ์';
    turnText = isForensic ? `ตาคุณ — ${what}` : `${forensicName} กำลัง${what}`;
  } else if (sub === 'discussion') {
    turnText = 'อภิปราย';
    endsAtMs = gs.discussionEndsAtMs ?? null;
  } else if (sub === 'presenting') {
    tone = isMyTurn ? 'you' : 'other';
    turnText = isMyTurn
      ? mustSolve
        ? 'ตาคุณ — รอบสุดท้าย ต้องไขคดี'
        : 'ตาคุณ — ไขคดีหรือผ่าน'
      : `ตา ${speakerName}`;
    endsAtMs = gs.turnEndsAtMs ?? null;
  } else if (hunting) {
    tone = isMurderer ? 'you' : 'other';
    turnText = isMurderer ? 'ตาคุณ — ชี้ตัวพยาน' : 'ฆาตกรกำลังชี้ตัวพยาน';
  }

  const meta = inIntro
    ? 'เตรียมเกม'
    : [
        round > 0 ? `รอบ ${round}/${CS_FILES_MAX_ROUNDS}` : 'ช่วงก่อเหตุ',
        `คุณคือ${CS_FILES_ROLE_LABEL_TH[gs.myRole]}`,
      ].join(' · ');

  // ── Choosing a pair on the boards ─────────────────────────────────────
  let picking: CsFilesPicking | null = null;
  if (night && isMurderer) {
    picking = {
      pick: crimePick,
      canPickFrom: (seatId) => seatId === myId,
      actionLabel: 'เลือกเป็นคำตอบ',
      onPick: (seatId, kind, cardId) => {
        const next = pickCard(crimePick, seatId, kind, cardId);
        setCrimePick(next);
        send({
          type: 'murderer_set_crime_draft',
          evidenceCardId: next.evidenceId,
          meansCardId: next.meansId,
        });
      },
    };
  } else if (solvePick) {
    picking = {
      pick: solvePick,
      canPickFrom: (seatId) => seatId !== myId,
      actionLabel: 'เลือกไขคดี',
      onPick: (seatId, kind, cardId) =>
        setSolving({ round, pick: pickCard(solvePick, seatId, kind, cardId) }),
    };
  }

  const canPinCards = !isForensic && (investigating || hunting) && picking == null;
  const tiles = gs.sceneTiles ?? [];
  const needing = gs.tilesNeedingPin ?? [];
  const pinsPlaced = needing.filter(
    (id) => tiles.find((tile) => tile.id === id)?.pinIndex != null,
  ).length;
  // The forensic scientist always works on the open tiles.
  const sceneOpen = forensicActs || !sceneFolded;

  // ── The action bar ────────────────────────────────────────────────────
  let hint: string | null = null;
  let tray: ReactNode = null;
  let buttons: ReactNode = null;

  if (night) {
    if (isMurderer) {
      const ready = crimePick.evidenceId != null && crimePick.meansId != null;
      hint = 'เลือกหลักฐาน 1 ใบ และวิธีฆ่า 1 ใบ จากการ์ดของคุณ';
      tray = <PickTray gameState={gs} pick={crimePick} />;
      buttons = (
        <Button
          variant="primary"
          size="lg"
          disabled={!ready}
          onClick={() => {
            if (crimePick.evidenceId && crimePick.meansId) {
              send({
                type: 'murderer_select_solution',
                evidenceCardId: crimePick.evidenceId,
                meansCardId: crimePick.meansId,
              });
            }
          }}
        >
          ยืนยันคำตอบ
        </Button>
      );
    } else if (gs.myRole === 'accomplice') {
      hint = `${nameOf(gs.murdererId)} คือฆาตกร — ดูว่าเขาเลือกใบไหนเป็นคำตอบ`;
    } else {
      hint = 'ทุกคนหลับตา — รอฆาตกรเลือกคำตอบ';
    }
  } else if (sub === 'placing_pins') {
    if (isForensic) {
      hint =
        round === 1
          ? `วางหมุดบนทุกแผ่น (${pinsPlaced}/${needing.length})`
          : `วางหมุดบนแผ่นใหม่ (${pinsPlaced}/${needing.length})`;
      buttons = (
        <Button
          variant="primary"
          size="lg"
          disabled={pinsPlaced < needing.length}
          onClick={() => send({ type: 'forensic_confirm_pins' })}
        >
          ยืนยันหมุด
        </Button>
      );
    } else {
      hint = `รอ ${forensicName} วางหมุด`;
    }
  } else if (sub === 'replacing_situation') {
    hint = isForensic
      ? 'เลือกแผ่นสถานการณ์เก่า 1 แผ่นที่จะเอาออก แล้ววางหมุดบนแผ่นใหม่'
      : `รอ ${forensicName} เลือกแผ่นสถานการณ์ที่จะเอาออก`;
  } else if (sub === 'discussion') {
    hint = isForensic
      ? 'คุณเป็นนักนิติฯ — ห้ามพูดหรือใบ้เพิ่ม'
      : 'คุยกันได้เลย แตะการ์ดเพื่อตัดใบที่คิดว่าไม่ใช่';
    buttons = (
      <Button variant="secondary" size="lg" onClick={() => send({ type: 'advance_to_presenting' })}>
        เริ่มรอบสืบสวน
      </Button>
    );
  } else if (sub === 'presenting') {
    if (solvePick) {
      const ready =
        solvePick.ownerId != null && solvePick.evidenceId != null && solvePick.meansId != null;
      hint = solvePick.ownerId
        ? `กล่าวหา ${nameOf(solvePick.ownerId)} — เลือกหลักฐานและวิธีฆ่าของคนเดียวกัน`
        : 'แตะหลักฐาน 1 ใบ และวิธีฆ่า 1 ใบ ของผู้เล่นคนเดียวกัน';
      tray = <PickTray gameState={gs} pick={solvePick} />;
      buttons = (
        <>
          <Button variant="secondary" size="lg" onClick={() => setSolving(null)}>
            ยกเลิก
          </Button>
          <Button
            variant="primary"
            size="lg"
            disabled={!ready}
            onClick={() => {
              if (solvePick.ownerId && solvePick.evidenceId && solvePick.meansId) {
                send({
                  type: 'solve_attempt',
                  targetPlayerId: solvePick.ownerId,
                  evidenceCardId: solvePick.evidenceId,
                  meansCardId: solvePick.meansId,
                });
                setSolving(null);
              }
            }}
          >
            ยืนยันไขคดี
          </Button>
        </>
      );
    } else if (isMyTurn) {
      hint = !canSolve
        ? 'คุณใช้สิทธิ์ไขคดีไปแล้ว'
        : mustSolve
          ? 'รอบสุดท้าย — ต้องไขคดี ผ่านไม่ได้'
          : 'ไขคดีได้ครั้งเดียวทั้งเกม ถ้ายังไม่แน่ใจให้ผ่าน';
      buttons = (
        <>
          {!mustSolve ? (
            <Button variant="secondary" size="lg" onClick={() => send({ type: 'pass_turn' })}>
              ผ่าน
            </Button>
          ) : null}
          {canSolve ? (
            <Button
              variant="primary"
              size="lg"
              onClick={() => setSolving({ round, pick: EMPTY_PICK })}
            >
              ขอไขคดี
            </Button>
          ) : null}
        </>
      );
    } else {
      hint = `รอ ${speakerName} ตัดสินใจ`;
    }
  } else if (hunting) {
    if (isMurderer) {
      hint = 'เลือกผู้เล่นที่คิดว่าเป็นพยาน';
      buttons = (
        <Button
          variant="primary"
          size="lg"
          disabled={huntPick == null}
          onClick={() => huntPick && send({ type: 'murderer_accuse_witness', targetId: huntPick })}
        >
          ยืนยันเป้าหมาย
        </Button>
      );
    } else {
      hint = 'รอฆาตกรชี้ตัวพยาน';
    }
  }

  // ── A wrong accusation is announced to the table ──────────────────────
  const history = gs.solveHistory ?? [];
  const lastAttempt = history[history.length - 1] ?? null;
  const announce =
    !finished &&
    lastAttempt &&
    !lastAttempt.correct &&
    history.length > seenAttempts &&
    landedAttempts >= history.length
      ? lastAttempt
      : null;

  // The forensic scientist keeps the answer in sight while choosing clues.
  const answer = gs.solution
    ? {
        owner: nameOf(gs.solution.ownerId),
        evidence: findCsFilesCard(gs, gs.solution.evidenceCardId),
        means: findCsFilesCard(gs, gs.solution.meansCardId),
      }
    : null;

  const roleMeta = ROLE_REVEAL_META[gs.myRole];
  const showTable = night || investigating || hunting || finished;

  return (
    <>
      <GameTable
        className="csf-page"
        topBar={
          <GameTopBar
            title="CS Files"
            meta={meta}
            turn={
              <TurnBanner tone={tone} endsAtMs={finished ? null : endsAtMs}>
                {turnText}
              </TurnBanner>
            }
            steps={
              inIntro ? undefined : (
                <TurnSteps
                  label="ลำดับของคดี"
                  current={
                    finished || hunting ? null : investigating ? (sub ?? null) : 'night_crime'
                  }
                  steps={[
                    { id: 'night_crime', label: 'ก่อเหตุ' },
                    {
                      id: sub === 'replacing_situation' ? 'replacing_situation' : 'placing_pins',
                      label: sub === 'replacing_situation' ? 'เปลี่ยนแผ่นสถานการณ์' : 'วางหมุด',
                    },
                    { id: 'discussion', label: 'อภิปราย' },
                    { id: 'presenting', label: 'ไขคดี' },
                  ]}
                />
              )
            }
            actions={
              !inIntro ? (
                <Button
                  variant="secondary"
                  size="sm"
                  aria-label="บทบาทของฉัน"
                  onClick={() => setRoleOpen(true)}
                >
                  <IdCard size={16} aria-hidden />
                  <span className="gk-topbar__label">บทบาท</span>
                </Button>
              ) : undefined
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <CsFilesSeats
            seats={buildCsFilesSeats(gs, myId)}
            myId={myId}
            showBadges={!inIntro}
            log={<CsFilesCaseLog gameState={gs} />}
          />
        }
        actions={
          inIntro || finished ? undefined : (
            <ActionBar steady hint={hint} tray={tray}>
              {buttons}
            </ActionBar>
          )
        }
      >
        <div className="csf-stage" data-intro={inIntro || undefined}>
          {gs.phase === 'composition' && gs.compositionAcknowledgeProgress ? (
            <CsFilesCompositionStage
              rolesInPlay={gs.roleRevealAllRoles ?? []}
              hasAcknowledged={gs.hasAcknowledgedComposition ?? false}
              progress={gs.compositionAcknowledgeProgress}
              onAcknowledge={() => send({ type: 'acknowledge_composition' })}
            />
          ) : null}

          {gs.phase === 'role_reveal' && gs.roleAcknowledgeProgress ? (
            <CsFilesRoleReveal
              myRole={gs.myRole}
              knownInfo={gs.knownInfo}
              hasAcknowledged={gs.hasAcknowledgedRole ?? false}
              progress={gs.roleAcknowledgeProgress}
              onAcknowledge={() => send({ type: 'acknowledge_role' })}
            />
          ) : null}

          {night && !isMurderer ? (
            <p className="csf-night">
              <Moon size={20} aria-hidden />
              {gs.myRole === 'accomplice'
                ? 'ฆาตกรกำลังเลือกคำตอบ — ใบที่เขาเลือกจะสว่างขึ้นบนการ์ดของเขา'
                : 'ช่วงก่อเหตุ — ฆาตกรกำลังเลือกหลักฐานและวิธีฆ่าของตัวเอง'}
            </p>
          ) : null}

          {hunting ? (
            <CsFilesWitnessHunt
              gameState={gs}
              myId={myId}
              targetId={isMurderer ? huntPick : (gs.witnessHuntDraft ?? null)}
              onPick={(targetId) => {
                setHuntPick(targetId);
                send({ type: 'murderer_set_witness_draft', targetId });
              }}
            />
          ) : null}

          {isForensic && answer && !finished ? (
            <section className="csf-answer" aria-label="คำตอบของคดี">
              <div className="csf-answer__cards">
                {answer.evidence ? (
                  <CsFilesCardFace card={answer.evidence.card} kind="evidence" />
                ) : null}
                {answer.means ? <CsFilesCardFace card={answer.means.card} kind="means" /> : null}
              </div>
              <p className="csf-answer__text">
                <span className="csf-answer__label">คำตอบของคดี · การ์ดของ {answer.owner}</span>
                <strong>
                  {answer.evidence?.card.label} + {answer.means?.card.label}
                </strong>
              </p>
            </section>
          ) : null}

          {tiles.length > 0 && showTable ? (
            <CsFilesScene
              gameState={gs}
              isForensic={isForensic}
              open={sceneOpen}
              onToggleOpen={() => setSceneFolded((folded) => !folded)}
              onPlacePin={(tileId, optionIndex) =>
                send({ type: 'forensic_place_pin', tileId, optionIndex })
              }
              onReplaceSituation={(tileId) => send({ type: 'forensic_replace_situation', tileId })}
            />
          ) : null}

          {showTable ? (
            <CsFilesSuspects
              gameState={gs}
              myId={myId}
              picking={picking}
              draft={
                night && gs.myRole === 'accomplice'
                  ? (gs.crimeDraft ?? { evidenceCardId: null, meansCardId: null })
                  : null
              }
              onTogglePin={
                canPinCards ? (cardId) => send({ type: 'toggle_card_pin', cardId }) : undefined
              }
            />
          ) : null}
        </div>
      </GameTable>

      {/* Dialogs sit outside the table; this scope keeps its button styles on them. */}
      <div className="app-night-page csf-overlays">
        <GameDialog
          open={announce != null}
          onClose={() => setSeenAttempts(history.length)}
          title="ไขคดีไม่สำเร็จ"
          description={
            announce ? `ไม่ใช่คู่นี้ — ${announce.playerName} หมดสิทธิ์ไขคดีแล้ว` : undefined
          }
          actions={
            <Button variant="primary" onClick={() => setSeenAttempts(history.length)}>
              รับทราบ
            </Button>
          }
        >
          {announce ? <CsFilesAttempt gameState={gs} attempt={announce} large /> : null}
        </GameDialog>

        <GameDialog
          open={roleOpen && !inIntro}
          onClose={() => setRoleOpen(false)}
          title={roleMeta.title}
          description={roleMeta.affiliation}
          actions={
            <Button variant="primary" onClick={() => setRoleOpen(false)}>
              ปิด
            </Button>
          }
        >
          <div className="csf-role">
            <img className="csf-role__art" src={csFilesRoleCardUrl(gs.myRole)} alt="" />
            <div className="csf-role__text">
              <p>{roleMeta.hint}</p>
              {gs.knownInfo && gs.knownInfo.length > 0 ? (
                <ul className="csf-role__known" aria-label="ข้อมูลที่คุณรู้">
                  {gs.knownInfo.map((known) => (
                    <li key={`${known.id}-${known.detail}`}>
                      <PlayerAvatar playerId={known.id} name={known.name} size={24} decorative />
                      <span className="csf-role__known-name">{known.name}</span>
                      <span className="csf-tag" data-tone="evil">
                        {known.detail}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
              {gs.solution ? (
                <p className="csf-role__note">
                  คุณรู้คำตอบของคดี — การ์ดที่ติดป้าย “คำตอบ” บนโต๊ะ อย่าเปิดเผยตรงๆ
                </p>
              ) : null}
            </div>
          </div>
        </GameDialog>

        {finished ? (
          <CsFilesGameOver gameState={gs} myId={myId} onLeave={onLeave} onRestart={onRestart} />
        ) : null}
      </div>
    </>
  );
}
