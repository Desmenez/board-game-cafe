import { useEffect, useState, type ReactNode } from 'react';
import {
  SECRET_HITLER_TURN_STEPS,
  secretHitlerPartyLabelTh,
  secretHitlerRoleLabelTh,
  secretHitlerWinReasonLabelTh,
  type SecretHitlerAction,
  type SecretHitlerPlayerView,
  type SecretHitlerViewPolicyCard,
} from 'shared';
import {
  ActionBar,
  GameDialog,
  GameTable,
  GameTopBar,
  Notice,
  SeatList,
  Standings,
  TurnBanner,
  TurnSteps,
  type TurnBannerTone,
} from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { PlayerHand } from '../../components/player-hand';
import { SecretIdentityReveal } from '../../components/secret-identity/SecretIdentityReveal';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { shBallotUrl, shPartyUrl, shPlacardUrl, shPolicyUrl, shRoleUrl } from './art';
import { SecretHitlerBoards } from './SecretHitlerBoards';
import './secret-hitler.css';

type Props = {
  gameState: SecretHitlerPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

const CREDIT = (
  <p className="sh-credit">
    Secret Hitler โดย Mike Boxleiter, Tommy Maranges, Max Temkin, Mac Schubert ·{' '}
    <a href="https://www.secrethitler.com" target="_blank" rel="noreferrer">
      secrethitler.com
    </a>{' '}
    · CC BY-NC-SA 4.0
  </p>
);

function seatStatus(p: SecretHitlerPlayerView['players'][number], phase: string): string {
  if (!p.alive) return 'ตาย';
  if (phase === 'election' && p.hasVoted) return 'โหวตแล้ว';
  if (phase === 'election' && !p.hasVoted) return 'ยังไม่โหวต';
  if (p.isPresident) return 'ประธานาธิบดี';
  if (p.isChancellor) return 'นายกรัฐมนตรี';
  if (p.isPresidentialCandidate) return 'ผู้สมัครประธานาธิบดี';
  if (p.isChancellorNominee) return 'ผู้สมัครนายกรัฐมนตรี';
  return '';
}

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

  let tone: TurnBannerTone = 'other';
  let turnText: ReactNode = view.lastEvent;
  if (gameOver) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (view.phase === 'election' || view.phase === 'role_reveal') {
    tone = view.canAct ? 'you' : 'waiting';
    if (view.phase === 'role_reveal') {
      turnText = view.canAct ? 'ดูบทบาทลับของคุณ แล้วกดรับทราบ' : 'รอทุกคนรับทราบบทบาท';
    } else {
      turnText = view.canAct ? 'โหวต Ja! หรือ Nein' : 'รอทุกคนโหวต';
    }
  } else if (view.canAct) {
    tone = 'you';
  }

  const seats = view.players.map((p) => {
    const canNominate =
      view.phase === 'nomination' && view.canAct && view.eligibleChancellorIds.includes(p.id);
    const canPower =
      view.phase === 'executive_action' &&
      view.canAct &&
      view.eligiblePowerTargetIds.includes(p.id);
    const clickable = canNominate || canPower;
    return {
      id: p.id,
      name: p.name,
      active: p.isPresidentialCandidate || p.isPresident || (clickable && selectedId === p.id),
      muted: !p.alive,
      mutedLabel: !p.alive ? 'ตาย' : undefined,
      status: seatStatus(p, view.phase),
      onClick: clickable ? () => setSelectedId((cur) => (cur === p.id ? null : p.id)) : undefined,
      trailing: (
        <span className="sh-seat-trail">
          {p.isPresident || p.isPresidentialCandidate ? (
            <img className="sh-placard" src={shPlacardUrl('president')} alt="ประธานาธิบดี" />
          ) : null}
          {p.isChancellor || p.isChancellorNominee ? (
            <img className="sh-placard" src={shPlacardUrl('chancellor')} alt="นายกรัฐมนตรี" />
          ) : null}
          {p.previouslyElectedPresident ? (
            <img
              className="sh-placard sh-placard--sm"
              src={shPlacardUrl('previouslyElectedPresident')}
              alt="เคยเป็นประธานาธิบดี"
            />
          ) : null}
          {p.previouslyElectedChancellor ? (
            <img
              className="sh-placard sh-placard--sm"
              src={shPlacardUrl('previouslyElectedChancellor')}
              alt="เคยเป็นนายกรัฐมนตรี"
            />
          ) : null}
          {!p.alive ? <span className="sh-seat-chip sh-seat-chip--dead">ตาย</span> : null}
          {p.confirmedNotHitler ? (
            <span className="sh-seat-chip sh-seat-chip--safe">ไม่ใช่ฮิตเลอร์</span>
          ) : null}
          {view.phase === 'election_reveal' && p.vote != null ? (
            <span className="sh-seat-chip">{p.vote ? 'Ja!' : 'Nein'}</span>
          ) : null}
        </span>
      ),
    };
  });

  let hint: ReactNode = view.lastEvent;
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
            imageClassName="aspect-[310/452]"
            acknowledged={view.hasAcknowledgedRole}
            onAcknowledge={() => send({ type: 'acknowledge_role' })}
            details={
              <>
                <p>
                  การ์ดพรรค: <strong>{secretHitlerPartyLabelTh(view.myParty)}</strong>
                  {view.myRole === 'hitler' ? ' (ฮิตเลอร์เป็นฟาสซิสต์)' : null}
                </p>
                <img
                  src={shPartyUrl(view.myParty)}
                  alt={secretHitlerPartyLabelTh(view.myParty)}
                  style={{ width: '7rem', aspectRatio: '387/569', objectFit: 'contain' }}
                />
                {view.knownAllies.length > 0 ? (
                  <ul className="sh-allies">
                    {view.knownAllies.map((a) => (
                      <li key={a.id}>
                        {a.name} — {secretHitlerRoleLabelTh(a.role)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>คุณไม่รู้บทบาทของคนอื่น</p>
                )}
              </>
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
    if (view.canAct) {
      tableExtra = (
        <div className="sh-ballot-row">
          <button
            type="button"
            className="sh-ballot-btn"
            data-selected={ballot === true}
            onClick={() => setBallot(true)}
          >
            <img src={shBallotUrl('ja')} alt="Ja!" />
          </button>
          <button
            type="button"
            className="sh-ballot-btn"
            data-selected={ballot === false}
            onClick={() => setBallot(false)}
          >
            <img src={shBallotUrl('nein')} alt="Nein" />
          </button>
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
          ยืนยันโหวต
        </Button>
      );
    }
  } else if (view.phase === 'election_reveal') {
    tableExtra = (
      <div className="sh-vote-grid">
        {view.players
          .filter((p) => p.alive)
          .map((p) => (
            <div key={p.id} className="sh-vote-card">
              <img src={shBallotUrl(p.vote ? 'ja' : 'nein')} alt={p.vote ? 'Ja!' : 'Nein'} />
              <span className="sh-vote-card__name">{p.name}</span>
            </div>
          ))}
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
        {view.vetoUnlocked ? (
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
    const label =
      power === 'investigate'
        ? 'สืบสมาชิกภาพ'
        : power === 'special_election'
          ? 'เรียกเลือกตั้งพิเศษ'
          : power === 'execution'
            ? 'ประหาร'
            : 'ใช้พลัง';
    hint = selectedId ? `ยืนยัน: ${label}` : `เลือกเป้าหมายเพื่อ${label}`;
    buttons = (
      <Button
        size="lg"
        disabled={!selectedId}
        onClick={() => {
          if (!selectedId || !power) return;
          if (power === 'investigate') send({ type: 'investigate', playerId: selectedId });
          else if (power === 'special_election')
            send({ type: 'call_special_election', playerId: selectedId });
          else if (power === 'execution') send({ type: 'execute', playerId: selectedId });
        }}
      >
        {label}
      </Button>
    );
  } else if (view.phase === 'power_result') {
    if (view.investigateResult) {
      tableExtra = (
        <div className="sh-role-stage">
          <p>
            สมาชิกภาพพรรคของ {view.investigateResult.targetName}:{' '}
            <strong>{secretHitlerPartyLabelTh(view.investigateResult.party)}</strong>
          </p>
          <img
            src={shPartyUrl(view.investigateResult.party)}
            alt={secretHitlerPartyLabelTh(view.investigateResult.party)}
            style={{ width: '8rem', aspectRatio: '387/569', objectFit: 'contain' }}
          />
        </div>
      );
    } else if (view.policyPeek) {
      tableExtra = (
        <div className="sh-role-stage">
          <p>3 ใบบนสุดของกองจั่ว (เรียงจากบนสุด)</p>
          <div className="sh-peek-row">
            {view.policyPeek.map((c) => (
              <img key={c.id} src={shPolicyUrl(c.type)} alt={c.type} />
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

  const iWon = Boolean(
    view.winner &&
    me &&
    ((view.winner === 'liberal' && view.myRole === 'liberal') ||
      (view.winner === 'fascist' && view.myRole !== 'liberal')),
  );

  const standingsRows = view.players.map((p, i) => ({
    id: p.id,
    playerId: p.id,
    name: p.name,
    value: p.role ? secretHitlerRoleLabelTh(p.role) : '—',
    detail: p.party ? secretHitlerPartyLabelTh(p.party) : undefined,
    rank: i + 1,
    isMe: p.id === myId,
  }));

  return (
    <>
      <GameTable
        className="sh-page"
        topBar={
          <GameTopBar
            title="Secret Hitler"
            meta={`ล.${view.liberalPolicies}/5 · ฟ.${view.fascistPolicies}/6 · โหวตตก ${view.electionTracker}`}
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            steps={
              view.phase === 'role_reveal' ? undefined : (
                <TurnSteps
                  label="ลำดับในหนึ่งรอบ"
                  current={gameOver ? null : view.turnStep}
                  steps={SECRET_HITLER_TURN_STEPS}
                />
              )
            }
            actions={
              !gameOver && view.myRole ? (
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
        seats={<SeatList myId={myId} seats={seats} ariaLabel="ผู้เล่น Secret Hitler" />}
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
        dock={showHand ? <div className="sh-hand-space" /> : undefined}
      >
        {tableExtra}
        {view.phase !== 'role_reveal' ? (
          <SecretHitlerBoards
            liberalPolicies={view.liberalPolicies}
            fascistPolicies={view.fascistPolicies}
            electionTracker={view.electionTracker}
            playerCount={view.playerCount}
            drawPileCount={view.drawPileCount}
            discardPileCount={view.discardPileCount}
          />
        ) : null}
        {view.phase !== 'role_reveal' ? CREDIT : null}
      </GameTable>

      {showHand ? (
        <PlayerHand
          className="sh-hand"
          cards={handCards}
          getCardId={(c) => c.id}
          renderCard={({ card }) => (
            <img
              className="sh-policy-face"
              src={shPolicyUrl(card.type)}
              alt={card.type === 'liberal' ? 'นโยบายลิเบอรัล' : 'นโยบายฟาสซิสต์'}
              draggable={false}
            />
          )}
          getPreview={(c) => ({
            src: shPolicyUrl(c.type),
            alt: c.type === 'liberal' ? 'นโยบายลิเบอรัล' : 'นโยบายฟาสซิสต์',
          })}
          dockPeek
          dragMode="none"
          selectedIds={handPick ? [handPick] : []}
          onSelectToggle={
            canPickHand ? (id) => setHandPick((cur) => (cur === id ? null : id)) : undefined
          }
          disabledCardIds={canPickHand ? [] : handCards.map((c) => c.id)}
        />
      ) : null}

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
          <Standings ariaLabel="บทบาทเมื่อจบเกม" rows={standingsRows} />
          <div className="sh-end-roles" aria-hidden>
            {view.players.map((p) =>
              p.roleArtKey ? (
                <div key={p.id} className="sh-end-role">
                  <img src={shRoleUrl(p.roleArtKey)} alt="" />
                  <span>
                    {p.name}
                    <br />
                    {p.role ? secretHitlerRoleLabelTh(p.role) : ''}
                  </span>
                </div>
              ) : null,
            )}
          </div>
          {CREDIT}
        </GameOverModal>
      ) : null}
    </>
  );
}
