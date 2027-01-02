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

/** Approximate slot widths from asset notes (fraction of board width). */
const LIB_SLOT_W = 14.5;
const FAS_SLOT_W_5 = 14.5;
const FAS_SLOT_W_7 = 14.2;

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
  const fasSlotW = playerCount <= 6 ? FAS_SLOT_W_5 : FAS_SLOT_W_7;
  // electionTracker 0 → space 1, 1 → space 2, 2 → space 3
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
                alt={`นโยบายลิเบอรัลช่อง ${slot.slot}`}
                style={{
                  left: `${slot.cx}%`,
                  top: `${slot.cy}%`,
                  width: `${LIB_SLOT_W}%`,
                }}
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
          <span className="sh-board__tracker-label" aria-hidden>
            โหวตตก {electionTracker}/3
          </span>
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
                alt={`นโยบายฟาสซิสต์ช่อง ${slot.slot}`}
                style={{
                  left: `${slot.cx}%`,
                  top: `${slot.cy}%`,
                  width: `${fasSlotW}%`,
                }}
                draggable={false}
              />
            ) : null,
          )}
          {showInvestigateOverlay ? (
            <span
              className="sh-board__power-badge"
              style={{
                left: `${fascistSlots[0]!.cx}%`,
                /* Sit above the slot art so an enacted policy stays readable. */
                top: `${Math.max(12, fascistSlots[0]!.cy - 28)}%`,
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
