import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import './game-kit.css';

export type GameEvent = {
  id: string;
  /** Short marker such as round.turn ("3.4") or a time. */
  tag?: ReactNode;
  text: ReactNode;
};

export type EventFeedProps = {
  /** Newest first. */
  events: GameEvent[];
  /** `list`: the full log. `latest`: one line with only the newest event. */
  variant?: 'list' | 'latest';
  emptyText?: string;
  className?: string;
};

/** What just happened, written the same way in every game. */
export function EventFeed({
  events,
  variant = 'list',
  emptyText = 'ยังไม่มีเหตุการณ์',
  className,
}: EventFeedProps) {
  if (variant === 'latest') {
    return (
      <p className={cn('gk-feed-latest', className)} role="status" aria-live="polite">
        {events[0]?.text ?? emptyText}
      </p>
    );
  }
  if (events.length === 0) {
    return <p className={cn('gk-feed__empty', className)}>{emptyText}</p>;
  }
  return (
    <ol className={cn('gk-feed', className)}>
      {events.map((event) => (
        <li key={event.id} className="gk-feed__item">
          {event.tag != null ? <span className="gk-feed__tag">{event.tag}</span> : null}
          <span>{event.text}</span>
        </li>
      ))}
    </ol>
  );
}
