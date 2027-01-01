import { SECRET_HITLER_BOARD_SLOTS } from 'shared';
import {
  shBoardFascistUrl,
  shBoardLiberalUrl,
  shDiscardPileUrl,
  shDrawPileUrl,
  shElectionMarkerUrl,
  shPolicyUrl,
} from './art';

type Props = {
  liberalPolicies: number;
  fascistPolicies: number;
  electionTracker: number;
  playerCount: number;
  drawPileCount: number;
  discardPileCount: number;
};

export function SecretHitlerBoards({
  liberalPolicies,
  fascistPolicies,
  electionTracker,
  playerCount,
  drawPileCount,
  discardPileCount,
}: Props) {
  const liberalSlots = SECRET_HITLER_BOARD_SLOTS.liberal.policySlots;
  const tracker = SECRET_HITLER_BOARD_SLOTS.liberal.electionTracker;
  const fascistKey = playerCount <= 6 ? 'fascist5to6' : 'fascist7to8';
  const fascistSlots = SECRET_HITLER_BOARD_SLOTS[fascistKey].policySlots;
  // electionTracker 0 → space 1, 1 → space 2, 2 → space 3 (chaos at 3 before reset)
  const markerSpace = Math.min(Math.max(electionTracker, 0), 3) + 1;
  const marker = tracker.find((t) => t.space === markerSpace) ?? tracker[0]!;
  const showInvestigateOverlay = playerCount >= 9;

  return (
    <div className="sh-boards">
      <div className="sh-board-stack">
        <div className="sh-board sh-board--liberal">
          <img
            className="sh-board__img"
            src={shBoardLiberalUrl()}
            alt="แทร็กนโยบายลิเบอรัล"
            draggable={false}
          />
          {liberalSlots.map((slot, i) =>
            i < liberalPolicies ? (
              <img
                key={`lib-${slot.slot}`}
                className="sh-board__token"
                src={shPolicyUrl('liberal')}
                alt=""
                style={{ left: `${slot.cx}%`, top: `${slot.cy}%` }}
                draggable={false}
              />
            ) : null,
          )}
          <img
            className="sh-board__marker"
            src={shElectionMarkerUrl()}
            alt={`ตัวนับเลือกตั้ง ${electionTracker}`}
            style={{ left: `${marker.cx}%`, top: `${marker.cy}%` }}
            draggable={false}
          />
        </div>

        <div className="sh-board sh-board--fascist">
          <img
            className="sh-board__img"
            src={shBoardFascistUrl(playerCount)}
            alt="แทร็กนโยบายฟาสซิสต์"
            draggable={false}
          />
          {fascistSlots.map((slot, i) =>
            i < fascistPolicies ? (
              <img
                key={`fas-${slot.slot}`}
                className="sh-board__token"
                src={shPolicyUrl('fascist')}
                alt=""
                style={{ left: `${slot.cx}%`, top: `${slot.cy}%` }}
                draggable={false}
              />
            ) : null,
          )}
          {showInvestigateOverlay ? (
            <span
              className="sh-board__power-badge"
              style={{
                left: `${fascistSlots[0]!.cx}%`,
                top: `${fascistSlots[0]!.cy}%`,
              }}
              title="Investigate Loyalty (9–10 คน)"
            >
              สืบ
            </span>
          ) : null}
        </div>
      </div>

      <div className="sh-piles" aria-label="กองนโยบาย">
        <div className="sh-pile">
          <img src={shDrawPileUrl()} alt="" className="sh-pile__img" draggable={false} />
          <span className="sh-pile__count">จั่ว {drawPileCount}</span>
        </div>
        <div className="sh-pile">
          <img src={shDiscardPileUrl()} alt="" className="sh-pile__img" draggable={false} />
          <span className="sh-pile__count">ทิ้ง {discardPileCount}</span>
        </div>
      </div>
    </div>
  );
}
