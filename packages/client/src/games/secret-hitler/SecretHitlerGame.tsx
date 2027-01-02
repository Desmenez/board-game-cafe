import { useEffect, useState, type ReactNode } from 'react';
import {
  SECRET_HITLER_TURN_STEPS,
  secretHitlerPartyLabelTh,
  secretHitlerRoleLabelTh,
  secretHitlerWinReasonLabelTh,
  type SecretHitlerAction,
  type SecretHitlerPlayerView,
  type SecretHitlerPublicPlayer,
  type SecretHitlerViewPolicyCard,
} from 'shared';
import {
  ActionBar,
  GameDialog,
  GameTable,
  GameTopBar,
  Notice,
  Standings,
  TurnBanner,
  TurnSteps,
  type TurnBannerTone,
} from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { SecretIdentityReveal } from '../../components/secret-identity/SecretIdentityReveal';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { shBallotUrl, shPartyUrl, shPolicyUrl, shRoleUrl } from './art';
import { SecretHitlerBoards } from './SecretHitlerBoards';
import { SecretHitlerSeats } from './SecretHitlerSeats';
import './secret-hitler.css';

type Props = {
  gameState: SecretHitlerPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

const POWER_LABEL = {
  investigate: 'สืบสมาชิกภาพ',
  policy_peek: 'แอบดูนโยบาย',
  special_election: 'เรียกเลือกตั้งพิเศษ',
  execution: 'ประหาร',
} as const;

function Ballot({ ja }: { ja: boolean }) {
  return (
    <img
      className="sh-ballot"
      data-kind={ja ? 'ja' : 'nein'}
      src={shBallotUrl(ja ? 'ja' : 'nein')}
      alt={ja ? 'Ja! (เห็นด้วย)' : 'Nein (ไม่เห็นด้วย)'}
      draggable={false}
    />
  );
}

/** The government being voted on, so nobody has to read it off the seat badges. */
function Government({
  president,
  chancellor,
}: {
  president?: SecretHitlerPublicPlayer;
  chancellor?: SecretHitlerPublicPlayer;
}) {
  if (!president || !chancellor) return null;
  return (
    <p className="sh-government">
      <span>
        ประธานาธิบดี <strong>{president.name}</strong>
      </span>
      <span>
        นายกรัฐมนตรี <strong>{chancellor.name}</strong>
      </span>
    </p>
  );
}

/** The private policies, whole and on the table: choosing one is all this step does. */
function PolicyChoice({
  cards,
  pickedId,
  onPick,
}: {
  cards: SecretHitlerViewPolicyCard[];
  pickedId: string | null;
  onPick?: (id: string) => void;
}) {
  return (
    <div className="sh-policies" role="group" aria-label="นโยบายในมือ">
      {cards.map((c) => (
        <button
          key={c.id}
          type="button"
          className="sh-policy"
          disabled={!onPick}
          aria-pressed={pickedId === c.id}
          onClick={() => onPick?.(c.id)}
        >
          <img src={shPolicyUrl(c.type)} alt={POLICY_LABEL[c.type]} draggable={false} />
        </button>
      ))}
    </div>
  );
}

const POLICY_LABEL = { liberal: 'นโยบายลิเบอรัล', fascist: 'นโยบายฟาสซิสต์' } as const;

const CREDIT = (
  <p className="sh-credit">
    Secret Hitler โดย Mike Boxleiter, Tommy Maranges, Max Temkin, Mac Schubert ·{' '}
    <a href="https://www.secrethitler.com" target="_blank" rel="noreferrer">
      secrethitler.com
    </a>{' '}
    · CC BY-NC-SA 4.0
  </p>
);

export function SecretHitlerGame({ gameState: view, myId, sendAction, onLeave, onRestart }: Props) {
  const send = (a: SecretHitlerAction) => sendAction(a);
  const gameOver = view.phase === 'game_over';
  const me = view.players.find((p) => p.id === myId);
  const alive = me?.alive !== false && me != null;
  const isSpectator = me == null;

  const [roleOpen, setRoleOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [ballot, setBallot] = useState<boolean | null>(null);
  const [handPick, setHandPick] = useState<string | null>(null);

  const handCards: SecretHitlerViewPolicyCard[] = view.presidentHand ?? view.chancellorHand ?? [];
  const showHand =
    !gameOver &&
    !isSpectator &&
    alive &&
    handCards.length > 0 &&
    (view.phase === 'legislative_president' ||
      view.phase === 'legislative_chancellor' ||
      view.phase === 'veto_decision');

  const canPickHand =
    view.canAct &&
    (view.phase === 'legislative_president' || view.phase === 'legislative_chancellor');

  useYourTurnToast(view.canAct && !gameOver, !gameOver);

  // Reset local picks when phase / hand contents change.
  const phaseKey = `${view.phase}:${view.presidentHand?.map((c) => c.id).join(',') ?? ''}:${view.chancellorHand?.map((c) => c.id).join(',') ?? ''}`;
  useEffect(() => {
    setSelectedId(null);
    setBallot(null);
    setHandPick(null);
  }, [phaseKey]);

  const president = view.players.find((p) => p.isPresident || p.isPresidentialCandidate);
  const chancellor = view.players.find((p) => p.isChancellor || p.isChancellorNominee);
  const powerLabel = view.pendingPower ? POWER_LABEL[view.pendingPower] : 'ใช้พลัง';

  let tone: TurnBannerTone = 'other';
  let turnText: ReactNode = view.lastEvent;
  if (view.canAct) tone = 'you';
  switch (view.phase) {
    case 'game_over':
      tone = 'waiting';
      turnText = 'เกมจบแล้ว';
      break;
    case 'role_reveal':
      if (!view.canAct) tone = 'waiting';
      turnText = view.canAct ? 'ดูบทบาทลับของคุณ แล้วกดรับทราบ' : 'รอทุกคนรับทราบบทบาท';
      break;
    case 'nomination':
      turnText = view.canAct
        ? 'ตาของคุณ — เลือกนายกรัฐมนตรี'
        : `${president?.name} กำลังเลือกนายกรัฐมนตรี`;
      break;
    case 'election':
      if (!view.canAct) tone = 'waiting';
      turnText = view.canAct ? 'โหวต Ja! หรือ Nein' : 'รอทุกคนโหวต';
      break;
    case 'legislative_president':
      turnText = view.canAct
        ? 'ตาของคุณ — ทิ้งนโยบาย 1 ใบ'
        : `ประธานาธิบดี ${president?.name} กำลังเลือกนโยบาย`;
      break;
    case 'legislative_chancellor':
      turnText = view.canAct
        ? 'ตาของคุณ — ลงนโยบาย 1 ใบ'
        : `นายกรัฐมนตรี ${chancellor?.name} กำลังเลือกนโยบาย`;
      break;
    case 'veto_decision':
      turnText = view.canAct ? 'ตาของคุณ — ตัดสิน Veto' : `รอ ${president?.name} ตัดสิน Veto`;
      break;
    case 'executive_action':
      turnText = view.canAct
        ? `ตาของคุณ — ${powerLabel}`
        : `${president?.name} กำลังใช้พลัง: ${powerLabel}`;
      break;
    case 'power_result':
      turnText = view.canAct ? 'ดูผลลับของคุณ แล้วกดเล่นต่อ' : `${president?.name} กำลังดูผลลับ`;
      break;
    case 'election_reveal':
      break;
  }

  const eligibleSeatIds =
    view.phase === 'nomination' && view.canAct
      ? view.eligibleChancellorIds
      : view.phase === 'executive_action' && view.canAct
        ? view.eligiblePowerTargetIds
        : [];

  // For people who are watching this step: what just happened, not the banner again.
  let hint: ReactNode = view.lastEvent;
  if (view.phase === 'nomination') {
    if (view.lastElectionPassed === false) {
      hint = `รัฐบาลก่อนหน้าโหวตไม่ผ่าน — โหวตตก ${view.electionTracker}/3`;
    } else {
      hint = view.lastEnactedPolicy
        ? `ลงล่าสุด: ${POLICY_LABEL[view.lastEnactedPolicy]}`
        : 'รอประธานาธิบดีเสนอชื่อ';
    }
  }
  if (me && !alive && !gameOver) {
    hint = 'คุณถูกประหารแล้ว — ดูเกมต่อได้ แต่โหวตหรือรับตำแหน่งไม่ได้';
  }
  let buttons: ReactNode = null;
  let tableExtra: ReactNode = null;

  if (view.phase === 'role_reveal') {
    hint = view.roleAcknowledgeProgress
      ? `รับทราบแล้ว ${view.roleAcknowledgeProgress.current}/${view.roleAcknowledgeProgress.total} คน`
      : null;
    tableExtra = (
      <div className="sh-role-stage">
        {view.myRole && view.myParty && view.myRoleArtKey ? (
          <SecretIdentityReveal
            imageSrc={shRoleUrl(view.myRoleArtKey)}
            imageAlt={secretHitlerRoleLabelTh(view.myRole)}
            title={secretHitlerRoleLabelTh(view.myRole)}
            affiliation={secretHitlerPartyLabelTh(view.myParty)}
            tone={view.myRole === 'liberal' ? 'good' : 'evil'}
            imageClassName="sh-role-art"
            showAcknowledge={false}
            acknowledged={view.hasAcknowledgedRole}
            onAcknowledge={() => send({ type: 'acknowledge_role' })}
            details={
              <div className="sh-role-details">
                {view.knownAllies.length > 0 ? (
                  <ul className="sh-allies" aria-label="คนที่คุณรู้บทบาท">
                    {view.knownAllies.map((a) => (
                      <li key={a.id}>
                        {a.name} — {secretHitlerRoleLabelTh(a.role)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>คุณไม่รู้บทบาทของคนอื่น</p>
                )}
                <figure className="sh-party">
                  <img src={shPartyUrl(view.myParty)} alt="" />
                  <figcaption>
                    การ์ดพรรค: <strong>{secretHitlerPartyLabelTh(view.myParty)}</strong>
                    {view.myRole === 'hitler' ? ' (ฮิตเลอร์เป็นฟาสซิสต์)' : null}
                  </figcaption>
                </figure>
              </div>
            }
          />
        ) : null}
        {CREDIT}
      </div>
    );
    buttons = (
      <Button
        size="lg"
        disabled={view.hasAcknowledgedRole}
        onClick={() => send({ type: 'acknowledge_role' })}
      >
        {view.hasAcknowledgedRole ? 'รับทราบแล้ว' : 'รับทราบ'}
      </Button>
    );
  } else if (view.phase === 'nomination' && view.canAct) {
    const name = view.players.find((p) => p.id === selectedId)?.name;
    hint = selectedId
      ? `เสนอ ${name} เป็นนายกรัฐมนตรี`
      : 'แตะที่นั่งผู้เล่นเพื่อเสนอชื่อนายกรัฐมนตรี';
    buttons = (
      <Button
        size="lg"
        disabled={!selectedId}
        onClick={() => {
          if (selectedId) send({ type: 'nominate_chancellor', playerId: selectedId });
        }}
      >
        เสนอชื่อ
      </Button>
    );
  } else if (view.phase === 'election') {
    hint = view.voteProgress
      ? `โหวตแล้ว ${view.voteProgress.current}/${view.voteProgress.total} คน`
      : null;
    if (view.hasVoted && ballot != null) {
      hint = `คุณโหวต ${ballot ? 'Ja!' : 'Nein'} แล้ว · ${view.voteProgress?.current}/${view.voteProgress?.total} คน`;
    }
    tableExtra = <Government president={president} chancellor={chancellor} />;
    if (view.canAct) {
      tableExtra = (
        <div className="sh-stage">
          <Government president={president} chancellor={chancellor} />
          <div className="sh-ballot-row" data-picked={ballot != null || undefined}>
            {[true, false].map((ja) => (
              <button
                key={String(ja)}
                type="button"
                className="sh-ballot-btn"
                aria-pressed={ballot === ja}
                onClick={() => setBallot(ja)}
              >
                <Ballot ja={ja} />
              </button>
            ))}
          </div>
        </div>
      );
      buttons = (
        <Button
          size="lg"
          disabled={ballot == null}
          onClick={() => {
            if (ballot != null) send({ type: 'vote', ja: ballot });
          }}
        >
          {ballot == null ? 'ยืนยันโหวต' : `ยืนยันโหวต ${ballot ? 'Ja!' : 'Nein'}`}
        </Button>
      );
    }
  } else if (view.phase === 'election_reveal') {
    tableExtra = (
      <div className="sh-stage">
        <Government president={president} chancellor={chancellor} />
        <div className="sh-vote-grid">
          {view.players
            .filter((p) => p.alive)
            .map((p) => (
              <div key={p.id} className="sh-vote-card">
                <Ballot ja={p.vote === true} />
                <span className="sh-vote-card__name">{p.name}</span>
              </div>
            ))}
        </div>
      </div>
    );
    hint = view.electionAcknowledgeProgress
      ? `รับทราบแล้ว ${view.electionAcknowledgeProgress.current}/${view.electionAcknowledgeProgress.total}`
      : null;
    if (view.canAct) {
      buttons = (
        <Button size="lg" onClick={() => send({ type: 'acknowledge_election' })}>
          รับทราบผลโหวต
        </Button>
      );
    }
  } else if (view.phase === 'legislative_president' && view.canAct) {
    hint = handPick ? 'ยืนยันทิ้งนโยบายที่เลือก' : 'เลือกนโยบาย 1 ใบที่จะทิ้ง';
    buttons = (
      <Button
        size="lg"
        disabled={!handPick}
        onClick={() => {
          if (handPick) send({ type: 'president_discard', policyId: handPick });
        }}
      >
        ทิ้งนโยบาย
      </Button>
    );
  } else if (view.phase === 'legislative_chancellor' && view.canAct) {
    hint = handPick ? 'ยืนยันลงนโยบายที่เลือก' : 'เลือกนโยบาย 1 ใบที่จะลง';
    buttons = (
      <>
        {view.vetoUnlocked && !view.vetoUsedThisSession ? (
          <Button variant="secondary" size="lg" onClick={() => send({ type: 'request_veto' })}>
            ขอ Veto
          </Button>
        ) : null}
        <Button
          size="lg"
          disabled={!handPick}
          onClick={() => {
            if (handPick) send({ type: 'chancellor_enact', policyId: handPick });
          }}
        >
          ลงนโยบาย
        </Button>
      </>
    );
  } else if (view.phase === 'veto_decision' && view.canAct) {
    hint = 'นายกรัฐมนตรีขอ Veto — ยอมหรือปฏิเสธ';
    buttons = (
      <>
        <Button
          variant="secondary"
          size="lg"
          onClick={() => send({ type: 'resolve_veto', accept: false })}
        >
          ปฏิเสธ Veto
        </Button>
        <Button size="lg" onClick={() => send({ type: 'resolve_veto', accept: true })}>
          ยอม Veto
        </Button>
      </>
    );
  } else if (view.phase === 'executive_action' && view.canAct) {
    const power = view.pendingPower;
    const target = view.players.find((p) => p.id === selectedId)?.name;
    hint = target ? `ยืนยัน: ${powerLabel} ${target}` : `แตะที่นั่งผู้เล่นเพื่อ${powerLabel}`;
    buttons = (
      <Button
        size="lg"
        variant={power === 'execution' ? 'danger' : 'primary'}
        disabled={!selectedId}
        onClick={() => {
          if (!selectedId || !power) return;
          if (power === 'investigate') send({ type: 'investigate', playerId: selectedId });
          else if (power === 'special_election')
            send({ type: 'call_special_election', playerId: selectedId });
          else if (power === 'execution') send({ type: 'execute', playerId: selectedId });
        }}
      >
        {power === 'execution' && target ? `ประหาร ${target}` : powerLabel}
      </Button>
    );
  } else if (view.phase === 'power_result') {
    if (view.investigateResult) {
      tableExtra = (
        <div className="sh-stage">
          <p>
            สมาชิกภาพพรรคของ {view.investigateResult.targetName}:{' '}
            <strong>{secretHitlerPartyLabelTh(view.investigateResult.party)}</strong>
          </p>
          <img
            src={shPartyUrl(view.investigateResult.party)}
            alt={secretHitlerPartyLabelTh(view.investigateResult.party)}
            className="sh-investigated"
          />
        </div>
      );
    } else if (view.policyPeek) {
      tableExtra = (
        <div className="sh-stage">
          <p>3 ใบบนสุดของกองจั่ว</p>
          <div className="sh-peek-row">
            {view.policyPeek.map((c, i) => (
              <figure key={c.id}>
                <img src={shPolicyUrl(c.type)} alt={POLICY_LABEL[c.type]} />
                <figcaption>{i === 0 ? 'ใบที่ 1 (บนสุด)' : `ใบที่ ${i + 1}`}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      );
    }
    if (view.canAct) {
      buttons = (
        <Button size="lg" onClick={() => send({ type: 'acknowledge_power' })}>
          รับทราบ — เล่นต่อ
        </Button>
      );
    }
  }

  if (showHand) {
    tableExtra = (
      <PolicyChoice
        cards={handCards}
        pickedId={handPick}
        onPick={canPickHand ? (id) => setHandPick((cur) => (cur === id ? null : id)) : undefined}
      />
    );
  }

  const iWon = Boolean(
    view.winner &&
    me &&
    ((view.winner === 'liberal' && view.myRole === 'liberal') ||
      (view.winner === 'fascist' && view.myRole !== 'liberal')),
  );

  const won = (p: SecretHitlerPublicPlayer) =>
    (p.role === 'liberal') === (view.winner === 'liberal');
  // Winners share first place, so the list reads as two teams rather than a 1–10 ranking.
  const standingsRows = [...view.players]
    .sort((a, b) => Number(won(b)) - Number(won(a)))
    .map((p) => ({
      id: p.id,
      playerId: p.id,
      name: p.name,
      value: p.role ? secretHitlerRoleLabelTh(p.role) : '—',
      detail: won(p) ? 'ชนะ' : 'แพ้',
      rank: won(p) ? 1 : 2,
      isMe: p.id === myId,
    }));

  return (
    <>
      <GameTable
        className="sh-page"
        topBar={
          <GameTopBar
            title="Secret Hitler"
            meta={
              <>
                <span className="sh-steps__full">
                  ลิเบอรัล {view.liberalPolicies}/5 · ฟาสซิสต์ {view.fascistPolicies}/6
                </span>
                <span className="sh-steps__short">
                  ล.{view.liberalPolicies}/5 · ฟ.{view.fascistPolicies}/6
                </span>
              </>
            }
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            steps={
              view.phase === 'role_reveal' ? undefined : (
                <TurnSteps
                  label="ลำดับในหนึ่งรอบ"
                  current={gameOver ? null : view.turnStep}
                  steps={SECRET_HITLER_TURN_STEPS.map((step) => ({
                    ...step,
                    label:
                      step.id === 'legislate' ? (
                        <>
                          <span className="sh-steps__full">ออกกฎหมาย</span>
                          <span className="sh-steps__short">กฎหมาย</span>
                        </>
                      ) : (
                        step.label
                      ),
                  }))}
                />
              )
            }
            actions={
              !gameOver && view.phase !== 'role_reveal' && view.myRole ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setRoleOpen(true)}
                >
                  ดูบทบาท
                </Button>
              ) : null
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <SecretHitlerSeats
            players={view.players}
            myId={myId}
            phase={view.phase}
            selectedId={selectedId}
            eligibleIds={eligibleSeatIds}
            onSelect={(id) => setSelectedId((cur) => (cur === id ? null : id))}
          />
        }
        notice={
          view.chaosJustOccurred ? (
            <Notice tone="info">โกลาหล — นโยบายจากกองจั่วถูกลงโดยไม่มีพลัง</Notice>
          ) : undefined
        }
        actions={
          <ActionBar hint={hint} steady>
            {buttons}
          </ActionBar>
        }
      >
        {tableExtra}
        {view.phase !== 'role_reveal' ? (
          <SecretHitlerBoards
            liberalPolicies={view.liberalPolicies}
            fascistPolicies={view.fascistPolicies}
            electionTracker={view.electionTracker}
            playerCount={view.playerCount}
            lastEnactedPolicy={view.lastEnactedPolicy}
            drawPileCount={view.drawPileCount}
            discardPileCount={view.discardPileCount}
          />
        ) : null}
        {view.phase !== 'role_reveal' ? CREDIT : null}
      </GameTable>

      <GameDialog
        open={roleOpen}
        onClose={() => setRoleOpen(false)}
        title="บทบาทของคุณ"
        size="lg"
        actions={
          <Button variant="secondary" onClick={() => setRoleOpen(false)}>
            ปิด
          </Button>
        }
      >
        {view.myRole && view.myParty ? (
          <div className="sh-role-sheet">
            <div className="sh-role-sheet__cards">
              <img
                data-kind="role"
                src={shRoleUrl(view.myRoleArtKey)}
                alt={secretHitlerRoleLabelTh(view.myRole)}
              />
              <img
                data-kind="party"
                src={shPartyUrl(view.myParty)}
                alt={secretHitlerPartyLabelTh(view.myParty)}
              />
            </div>
            <p>
              {secretHitlerRoleLabelTh(view.myRole)} · {secretHitlerPartyLabelTh(view.myParty)}
            </p>
            {view.knownAllies.length > 0 ? (
              <ul className="sh-allies">
                {view.knownAllies.map((a) => (
                  <li key={a.id}>
                    {a.name} — {secretHitlerRoleLabelTh(a.role)}
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="sh-credit" style={{ marginTop: 0 }}>
              ระวังคนข้างๆ — ปิดแผ่นนี้เมื่อคุยกัน
            </p>
          </div>
        ) : (
          <p>ไม่มีบทบาทให้แสดง</p>
        )}
      </GameDialog>

      {gameOver ? (
        <GameOverModal
          titleId="secret-hitler-game-over"
          gameId="secret-hitler"
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? 'win' : 'default'}
        >
          <h2
            id="secret-hitler-game-over"
            style={{ textAlign: 'center', margin: '0 0 0.35rem', fontSize: '1.15rem' }}
          >
            {view.winner === 'liberal' ? 'ลิเบอรัลชนะ' : 'ฟาสซิสต์ชนะ'}
          </h2>
          <p style={{ textAlign: 'center', margin: '0 0 0.75rem', fontSize: '0.88rem' }}>
            {view.winReason ? secretHitlerWinReasonLabelTh(view.winReason) : null}
          </p>
          <Standings className="sh-standings" ariaLabel="บทบาทเมื่อจบเกม" rows={standingsRows} />
          {CREDIT}
        </GameOverModal>
      ) : null}
    </>
  );
}
