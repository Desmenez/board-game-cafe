import { Layers, Ticket } from 'lucide-react';
import type { ReactNode } from 'react';
import { flyAnchor } from '../../../components/game-kit';
import { ttrAnchor } from '../ttrFlights';

export type TtrHandTab = 'trains' | 'tickets';

type Props = {
  tab: TtrHandTab;
  onTab: (tab: TtrHandTab) => void;
  trainCount: number;
  ticketCount: number;
  /** Tickets cannot be browsed while cards are being picked to pay. */
  ticketsDisabled?: boolean;
  /** Replaces the tabs with a title: the dealt tickets are being chosen. */
  choiceTitle?: string;
  children: ReactNode;
};

/** The viewer's own area: train cards and destination tickets. */
export function TtrHand({
  tab,
  onTab,
  trainCount,
  ticketCount,
  ticketsDisabled = false,
  choiceTitle,
  children,
}: Props) {
  return (
    <section className="ttr-hand" aria-label="การ์ดบนมือคุณ" {...flyAnchor(ttrAnchor.hand)}>
      {choiceTitle ? (
        <h2 className="ttr-hand__title">{choiceTitle}</h2>
      ) : (
        <div className="ttr-hand__tabs" role="tablist" aria-label="ประเภทการ์ดบนมือ">
          <button
            type="button"
            role="tab"
            className="ttr-hand__tab"
            aria-selected={tab === 'trains'}
            onClick={() => onTab('trains')}
          >
            <Layers size={15} aria-hidden />
            <span className="ttr-hand__tab-label">รถไฟ</span>
            <span className="ttr-hand__tab-n">{trainCount}</span>
          </button>
          <button
            type="button"
            role="tab"
            className="ttr-hand__tab"
            aria-selected={tab === 'tickets'}
            disabled={ticketsDisabled}
            onClick={() => onTab('tickets')}
            {...flyAnchor(ttrAnchor.handTickets)}
          >
            <Ticket size={15} aria-hidden />
            <span className="ttr-hand__tab-label">ตั๋ว</span>
            <span className="ttr-hand__tab-n">{ticketCount}</span>
          </button>
        </div>
      )}
      <div className="ttr-hand__body" role={choiceTitle ? undefined : 'tabpanel'}>
        {children}
      </div>
    </section>
  );
}
