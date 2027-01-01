import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BookOpen } from 'lucide-react';
import {
  WTTD_DUNGEON_LOSSES_TO_ELIMINATE,
  WTTD_EQUIPMENT_BY_CLASS,
  wttdExplorerBaseHp,
  type WttdAction,
  type WttdEquipmentId,
  type WttdHeroClass,
  type WttdMonsterPower,
  type WttdPlayerView,
} from 'shared';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  Standings,
  TurnBanner,
  type TurnBannerTone,
  TurnSteps,
} from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { fireWttdDungeonRoundSurviveConfetti } from '../../utils/winCelebration';
import { WttdAuction } from './components/WttdAuction';
import {
  WttdEquipmentDialog,
  WttdGuideDialog,
  WttdMonsterDialog,
  WttdOutcomeDialog,
  WttdVorpalDialog,
  type WttdRoundOutcome,
} from './components/WttdDialogs';
import { WttdDungeonStage } from './components/WttdDungeon';
import { WttdEquipmentDock, type WttdDockCard } from './components/WttdEquipmentDock';
import { WttdSeats } from './components/WttdSeats';
import {
  WttdHeroPickStage,
  WttdPostDungeonStage,
  WttdRoleRevealStage,
} from './components/WttdSetup';
import { useWttdCombat } from './useWttdCombat';
import { WTTD_HERO_TITLE, WTTD_MODE_LABEL, wttdEqLabel } from './wttdView';
import './welcome-to-the-dungeon.css';

const GAME_OVER_TITLE_ID = 'wttd-game-over';

interface Props {
  gameState: WttdPlayerView;
  myId: string;
  sendAction: (action: WttdAction) => void;
  onLeave: () => void;
  onRestart?: () => void;
  isHost?: boolean;
}

const PHASE_LABEL: Record<WttdPlayerView['phase'], string> = {
  game_over: 'จบเกม',
  hero_pick: 'เลือกฮีโร่',
  role_reveal: 'เปิดเผยบทบาท',
  post_dungeon_hero: 'ฮีโร่กลางโต๊ะหลังดันเจี้ยน',
  bidding: 'ประมูลดันเจี้ยน',
  dungeon: 'เข้าดันเจี้ยน',
};

/** Shows how the dungeon run that just ended went, once, when the phase leaves `dungeon`. */
function useRoundOutcome(view: WttdPlayerView) {
  const [outcome, setOutcome] = useState<WttdRoundOutcome | null>(null);
  const snapRef = useRef<{
    explorerId: string;
    name: string;
    trophies: number;
    dungeonLosses: number;
    heroClass: WttdHeroClass;
  } | null>(null);
  const wasDungeonRef = useRef(view.phase === 'dungeon');
  const handledRef = useRef(false);
  const seqRef = useRef(0);

  useEffect(() => {
    if (view.phase === 'dungeon' && view.explorerId) {
      handledRef.current = false;
      const explorer = view.players.find((player) => player.id === view.explorerId);
      if (explorer) {
        snapRef.current = {
          explorerId: explorer.id,
          name: explorer.name,
          trophies: explorer.trophies,
          dungeonLosses: explorer.dungeonLosses,
          heroClass: view.playerHero[explorer.id] ?? 'warrior',
        };
      }
      wasDungeonRef.current = true;
      return;
    }

    const wasDungeon = wasDungeonRef.current;
    wasDungeonRef.current = false;
    const snap = snapRef.current;
    if (!wasDungeon || handledRef.current || !snap) return;
    handledRef.current = true;

    const explorer = view.players.find((player) => player.id === snap.explorerId);
    const survived = explorer != null && explorer.trophies > snap.trophies;
    const lost = explorer == null || explorer.dungeonLosses > snap.dungeonLosses;
    if (!survived && !lost) return;

    seqRef.current += 1;
    setOutcome({
      survived,
      explorerName: explorer?.name ?? snap.name,
      heroClass: snap.heroClass,
      seq: seqRef.current,
    });
    if (survived) fireWttdDungeonRoundSurviveConfetti();
  }, [view.phase, view.players, view.explorerId, view.playerHero]);

  return [outcome, () => setOutcome(null)] as const;
}

export function WelcomeToTheDungeonGame({
  gameState,
  myId,
  sendAction,
  onLeave,
  onRestart,
  isHost,
}: Props) {
  const view = gameState;
  const phase = view.phase;
  const bidding = phase === 'bidding' ? view.bidding : null;
  const explorerId = view.explorerId;
  const isExplorer = explorerId != null && explorerId === myId;
  const nameOf = (id: string | null | undefined) =>
    view.players.find((player) => player.id === id)?.name ?? 'ผู้เล่น';

  const myPendingDraw =
    bidding?.pendingDraw && bidding.pendingDraw.playerId === myId ? bidding.pendingDraw : null;
  const myTurnBidding =
    bidding != null &&
    !bidding.pendingDraw &&
    bidding.currentTurnPlayerId === myId &&
    !view.awaitingDungeonEntry;
  const awaitingMyEntry = phase === 'bidding' && view.awaitingDungeonEntry && isExplorer;

  const combat = useWttdCombat(view, isExplorer, sendAction);
  const [outcome, dismissOutcome] = useRoundOutcome(view);

  const needsMe =
    myTurnBidding ||
    myPendingDraw != null ||
    awaitingMyEntry ||
    combat.canReveal ||
    combat.inResolve ||
    (combat.awaitingRevive && isExplorer);
  useYourTurnToast(needsMe, phase !== 'game_over');

  const [zoomEq, setZoomEq] = useState<WttdEquipmentId | null>(null);
  const [zoomMonster, setZoomMonster] = useState<WttdMonsterPower | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [discardEq, setDiscardEq] = useState<WttdEquipmentId | null>(null);
  const [vorpalOpen, setVorpalOpen] = useState(false);
  const [vorpalPick, setVorpalPick] = useState<WttdMonsterPower | null>(null);

  // The card picked to discard only lives while the drawn monster is waiting.
  const hasPendingDraw = myPendingDraw != null;
  useEffect(() => {
    if (!hasPendingDraw) setDiscardEq(null);
  }, [hasPendingDraw]);

  // After a dungeon, the explorer's pick for the table's hero starts on the current one.
  const sharedHero = view.postDungeonHeroChoice?.sharedHero ?? view.myHero;
  const [postHero, setPostHero] = useState<WttdHeroClass>(sharedHero);
  useEffect(() => {
    setPostHero(sharedHero);
  }, [sharedHero]);

  const orderedPlayers = useMemo(() => {
    const byId = new Map(view.players.map((player) => [player.id, player]));
    const order = view.tableOrder.length > 0 ? view.tableOrder : view.players.map((p) => p.id);
    return order
      .map((id) => byId.get(id))
      .filter((player): player is WttdPlayerView['players'][number] => Boolean(player));
  }, [view.players, view.tableOrder]);

  const activePlayerId =
    phase === 'bidding'
      ? view.awaitingDungeonEntry
        ? explorerId
        : (bidding?.currentTurnPlayerId ?? null)
      : phase === 'dungeon'
        ? explorerId
        : phase === 'post_dungeon_hero'
          ? (view.postDungeonHeroChoice?.explorerId ?? null)
          : null;

  const enterDungeon = () => {
    if (view.needsVorpalPrecogBeforeDungeonEntry) {
      setVorpalPick(null);
      setVorpalOpen(true);
      return;
    }
    sendAction({ type: 'dungeon_enter' });
  };
  const confirmVorpal = () => {
    if (vorpalPick == null) return;
    sendAction({ type: 'dungeon_enter', vorpalPrecogPower: vorpalPick });
    setVorpalOpen(false);
    setVorpalPick(null);
  };

  // ── What each phase puts on the table, in the banner and in the action bar ──
  let tone: TurnBannerTone = 'waiting';
  let turnText: string = PHASE_LABEL[phase];
  let hint: ReactNode = null;
  let buttons: ReactNode = null;
  let stage: ReactNode = null;
  let dock: ReactNode = null;

  if (phase === 'game_over') {
    hint = view.gameResult?.reason ?? 'ขอบคุณที่เล่นด้วยกัน';
    stage = (
      <div className="wd-stage">
        <h2 className="wd-stage__title">เกมจบ</h2>
        <p className="wd-stage__lead">{view.gameResult?.reason}</p>
      </div>
    );
  } else if (phase === 'hero_pick' && view.heroPick) {
    const pick = view.heroPick;
    stage = (
      <WttdHeroPickStage
        view={view}
        myId={myId}
        onPick={(heroClass) => sendAction({ type: 'wttd_select_hero', heroClass })}
      />
    );
    if (pick.mode === 'choose') {
      const ready = pick.ready[myId] === true;
      tone = ready ? 'waiting' : 'you';
      hint = `สถานะโต๊ะ — พร้อมแล้ว ${pick.readyCount}/${pick.totalPlayers} คน`;
      buttons = (
        <Button
          size="lg"
          variant={ready ? 'secondary' : 'primary'}
          disabled={pick.preferences[myId] == null}
          onClick={() => sendAction({ type: 'wttd_set_ready', ready: !ready })}
        >
          {ready ? 'ยกเลิกการพร้อม' : 'พร้อมเล่น!'}
        </Button>
      );
    } else {
      hint = 'ระบบสุ่มคลาสเดียวให้ทุกคน — รอสักครู่…';
    }
  } else if (phase === 'role_reveal' && view.roleReveal) {
    const reveal = view.roleReveal;
    tone = reveal.hasAcknowledged ? 'waiting' : 'you';
    stage = <WttdRoleRevealStage hero={reveal.myHero} />;
    hint = `ผู้เล่นรับทราบแล้ว ${reveal.acknowledgeProgress.current}/${reveal.acknowledgeProgress.total} คน`;
    buttons = reveal.hasAcknowledged ? (
      <Button size="lg" variant="secondary" disabled>
        คุณรับทราบแล้ว — รอผู้อื่น…
      </Button>
    ) : (
      <Button size="lg" onClick={() => sendAction({ type: 'wttd_role_ack' })}>
        รับทราบ — เข้าสู่เกม
      </Button>
    );
  } else if (phase === 'post_dungeon_hero' && view.postDungeonHeroChoice) {
    const choice = view.postDungeonHeroChoice;
    stage = (
      <WttdPostDungeonStage view={view} myId={myId} selected={postHero} onSelect={setPostHero} />
    );
    if (choice.explorerId === myId) {
      const keep = postHero === choice.sharedHero;
      tone = 'you';
      hint = 'คุณจะเป็นคนเปิดประมูลคนแรก';
      buttons = (
        <Button
          size="lg"
          onClick={() =>
            sendAction(
              keep
                ? { type: 'wttd_post_dungeon_hero' }
                : { type: 'wttd_post_dungeon_hero', heroClass: postHero },
            )
          }
        >
          {keep
            ? `คง ${WTTD_HERO_TITLE[choice.sharedHero]} และเริ่มประมูล`
            : `ใช้ ${WTTD_HERO_TITLE[postHero]} และเริ่มประมูล`}
        </Button>
      );
    } else {
      tone = 'other';
      turnText = `รอ ${nameOf(choice.explorerId)}`;
      hint = `ฮีโร่ปัจจุบัน: ${WTTD_HERO_TITLE[choice.sharedHero]}`;
    }
  } else if (phase === 'bidding') {
    const equipment = view.hero.equipment;
    stage = (
      <WttdAuction
        view={view}
        pendingPower={myPendingDraw?.power ?? null}
        onZoomMonster={setZoomMonster}
      />
    );
    dock = (
      <WttdEquipmentDock
        label="อุปกรณ์ของคุณในเฟสนี้"
        cards={WTTD_EQUIPMENT_BY_CLASS[view.myHero].map(
          (id): WttdDockCard => ({
            id,
            gone: !equipment.includes(id),
            selectable: myPendingDraw != null && equipment.includes(id),
            selected: discardEq === id,
          }),
        )}
        onSelect={(id) => setDiscardEq((current) => (current === id ? null : id))}
        onZoom={setZoomEq}
      />
    );
    if (view.awaitingDungeonEntry) {
      tone = isExplorer ? 'you' : 'other';
      turnText = `${nameOf(explorerId)} ชนะประมูล`;
      if (isExplorer) {
        hint = view.needsVorpalPrecogBeforeDungeonEntry
          ? 'คุณมีดาบ/มีดวอร์ปัล — กด «เข้าสู่ดันเจี้ยน» เพื่อเลือกพลังมอนเป้าหมายก่อนเข้า'
          : 'กดเข้าสู่ดันเจี้ยนเพื่อเริ่มรอบ';
        buttons = (
          <Button size="lg" onClick={enterDungeon}>
            เข้าสู่ดันเจี้ยน
          </Button>
        );
      } else {
        hint = 'รอผู้เข้ากดเริ่ม…';
      }
    } else if (myPendingDraw) {
      tone = 'you';
      turnText = `คุณจั่วมอนแล้ว — พลัง ${myPendingDraw.power}`;
      hint =
        equipment.length > 0
          ? 'เลือกการ์ดอุปกรณ์ด้านล่าง แล้วกดเอาออก'
          : 'ไม่มีอุปกรณ์เหลือ — ต้องใส่มอนในดันเจี้ยน';
      buttons = (
        <>
          {equipment.length > 0 ? (
            <Button
              size="lg"
              variant="secondary"
              disabled={!discardEq}
              onClick={() => {
                if (discardEq) {
                  sendAction({ type: 'bidding_discard_monster', equipmentId: discardEq });
                }
              }}
            >
              {discardEq
                ? `เอา ${wttdEqLabel(discardEq)} ออกจากเกม`
                : 'เอาอุปกรณ์ออก (เลือกการ์ดก่อน)'}
            </Button>
          ) : null}
          <Button size="lg" onClick={() => sendAction({ type: 'bidding_add_to_dungeon' })}>
            ใส่เข้าดันเจี้ยน
          </Button>
        </>
      );
    } else if (myTurnBidding) {
      tone = 'you';
      turnText = 'เทิร์นคุณ — จั่วมอนหรือผ่าน';
      hint = `แพ้ในดันเจี้ยน ${WTTD_DUNGEON_LOSSES_TO_ELIMINATE} ครั้ง = ออกจากเกม`;
      buttons = (
        <>
          <Button size="lg" variant="danger" onClick={() => sendAction({ type: 'bidding_pass' })}>
            ผ่าน
          </Button>
          <Button size="lg" onClick={() => sendAction({ type: 'bidding_draw' })}>
            จั่วมอน
          </Button>
        </>
      );
    } else {
      tone = 'other';
      turnText = `ถึงคิว: ${nameOf(bidding?.currentTurnPlayerId)}`;
      hint = `รอ ${nameOf(bidding?.currentTurnPlayerId)} เล่น…`;
    }
  } else if (phase === 'dungeon' && explorerId) {
    const equipment = view.hero.equipment;
    const heroClass = view.playerHero[explorerId] ?? view.myHero;
    stage = <WttdDungeonStage view={view} combat={combat} />;
    dock = (
      <WttdEquipmentDock
        label={isExplorer ? 'อุปกรณ์ของคุณในเฟสนี้' : 'อุปกรณ์ในชุด'}
        cards={WTTD_EQUIPMENT_BY_CLASS[heroClass].map((id): WttdDockCard => {
          if (!equipment.includes(id))
            return { id, gone: true, selectable: false, selected: false };
          const state = combat.eqState(id);
          return { id, gone: false, ...state };
        })}
        onSelect={combat.toggleEq}
        onZoom={setZoomEq}
      />
    );
    tone = isExplorer ? 'you' : 'other';
    turnText = `${nameOf(explorerId)} อยู่ในดันเจี้ยน`;
    if (!isExplorer) {
      hint = 'คุณรออยู่นอกดันเจี้ยน — ดูการตัดสินของผู้เข้า';
    } else if (combat.awaitingRevive) {
      turnText = 'หมดสติ — โพชันคืนชีพ';
      hint = (
        <>
          ดื่มโพชันเพื่อคืนชีพที่ HP เท่าฐานคลาส (<strong>{wttdExplorerBaseHp(heroClass)}</strong>)
          ไม่รวมโบนัสจากอุปกรณ์ — ใช้ได้ครั้งเดียวในรอบนี้ หรือยอมแพ้รอบ
        </>
      );
      buttons = (
        <>
          <Button
            size="lg"
            variant="danger"
            onClick={() => sendAction({ type: 'dungeon_accept_death' })}
          >
            ยอมรับความพ่ายแพ้
          </Button>
          <Button size="lg" onClick={() => sendAction({ type: 'dungeon_healing_potion_revive' })}>
            ดื่มโพชันคืนชีพ
          </Button>
        </>
      );
    } else if (combat.inResolve) {
      hint =
        combat.noPlayNote ??
        'เลือกการ์ดที่ตรงแพ้ทางหรือการ์ดพิเศษที่เล่นได้ แล้วกดเล่นการ์ด — หรือรับดาเมจ (การ์ดสวมใส่ใช้แพ้ทางไม่ได้)';
      buttons = (
        <>
          <Button
            size="lg"
            variant="secondary"
            disabled={!combat.selectedPlayable}
            onClick={combat.play}
          >
            เล่นการ์ด
          </Button>
          <Button size="lg" disabled={combat.fightBusy} onClick={combat.takeDamage}>
            รับดาเมจ {combat.currentPower}
          </Button>
        </>
      );
    } else if (combat.canReveal) {
      hint = 'เมื่อเปิดมอนแล้ว: เลือกการ์ดที่ตรงแพ้ทางหรือการ์ดพิเศษ — หรือรับดาเมจ';
      buttons = (
        <Button size="lg" disabled={combat.fightBusy} onClick={combat.reveal}>
          เปิดการ์ดถัดไป
        </Button>
      );
    }
  }

  const winners = view.gameResult?.winners ?? [];
  const iWon = winners.includes(myId);
  const ranked = [...view.players].sort(
    (a, b) =>
      Number(winners.includes(b.id)) - Number(winners.includes(a.id)) ||
      b.trophies - a.trophies ||
      a.dungeonLosses - b.dungeonLosses,
  );
  const winnerNames = winners.map((id) => nameOf(id));
  const restart = isHost ? onRestart : undefined;

  return (
    <>
      <GameTable
        className="wd-page"
        topBar={
          <GameTopBar
            title="Welcome to the Dungeon"
            meta={
              phase === 'hero_pick'
                ? `โหมด: ${WTTD_MODE_LABEL[view.heroPickMode]}`
                : `${PHASE_LABEL[phase]} · ชนะครบ ${view.trophiesToWin} ครั้งเพื่อชนะเกม`
            }
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            steps={
              phase === 'role_reveal' ? undefined : (
                <TurnSteps
                  label="ลำดับในหนึ่งรอบ"
                  current={
                    phase === 'hero_pick' || phase === 'post_dungeon_hero'
                      ? 'hero'
                      : phase === 'bidding' || phase === 'dungeon'
                        ? phase
                        : null
                  }
                  steps={[
                    { id: 'hero', label: 'เลือกฮีโร่' },
                    { id: 'bidding', label: 'ประมูล' },
                    { id: 'dungeon', label: 'ลงดันเจี้ยน' },
                  ]}
                />
              )
            }
            actions={
              <Button
                variant="secondary"
                size="sm"
                aria-label="ไกด์มอนสเตอร์"
                onClick={() => setGuideOpen(true)}
              >
                <BookOpen size={16} aria-hidden />
                <span className="gk-topbar__label">ไกด์มอนสเตอร์</span>
              </Button>
            }
            onLeave={onLeave}
            onRestart={restart}
          />
        }
        seats={
          <WttdSeats
            view={view}
            players={orderedPlayers}
            myId={myId}
            activePlayerId={activePlayerId}
          />
        }
        actions={
          <ActionBar className="wd-actions" hint={hint} steady ariaLabel="การกระทำในตานี้">
            {buttons}
          </ActionBar>
        }
        dock={dock ?? undefined}
      >
        {stage}
      </GameTable>

      <WttdEquipmentDialog id={zoomEq} onClose={() => setZoomEq(null)} />
      <WttdMonsterDialog
        power={zoomMonster}
        onClose={() => setZoomMonster(null)}
        onOpenGuide={() => {
          setZoomMonster(null);
          setGuideOpen(true);
        }}
      />
      <WttdGuideDialog
        open={guideOpen}
        trophiesToWin={view.trophiesToWin}
        onClose={() => setGuideOpen(false)}
      />
      <WttdVorpalDialog
        open={vorpalOpen}
        selected={vorpalPick}
        onSelect={setVorpalPick}
        onCancel={() => {
          setVorpalOpen(false);
          setVorpalPick(null);
        }}
        onConfirm={confirmVorpal}
      />
      <WttdOutcomeDialog outcome={outcome} onClose={dismissOutcome} />

      {phase === 'game_over' && view.gameResult && outcome == null ? (
        <GameOverModal
          titleId={GAME_OVER_TITLE_ID}
          gameId="welcome-to-the-dungeon"
          onLeave={onLeave}
          onRestart={restart}
          tone={iWon ? 'win' : 'lose'}
        >
          <div className="wd-end">
            <h2 id={GAME_OVER_TITLE_ID} className="wd-end__title">
              {iWon ? 'ยินดีด้วย — คุณชนะ!' : 'เกมจบ'}
            </h2>
            <p className="wd-end__reason">
              {iWon
                ? 'คุณครองชัยในเกมนี้'
                : winnerNames.length > 0
                  ? `ผู้ชนะ: ${winnerNames.join(' · ')}`
                  : 'ขอบคุณที่เล่นด้วยกัน'}
            </p>
            <p className="wd-end__reason">{view.gameResult.reason}</p>
            <Standings
              ariaLabel="สรุปโต๊ะ"
              rows={ranked.map((player) => ({
                id: player.id,
                playerId: player.id,
                name: player.name,
                rank: winners.includes(player.id)
                  ? 1
                  : 1 + ranked.filter((other) => other.trophies > player.trophies).length,
                isMe: player.id === myId,
                value: `ถ้วยชัย ${player.trophies}`,
                detail: `${WTTD_HERO_TITLE[view.playerHero[player.id] ?? 'warrior']} · พ่ายในดันเจี้ยน ${player.dungeonLosses}/${WTTD_DUNGEON_LOSSES_TO_ELIMINATE}`,
              }))}
            />
          </div>
        </GameOverModal>
      ) : null}
    </>
  );
}
