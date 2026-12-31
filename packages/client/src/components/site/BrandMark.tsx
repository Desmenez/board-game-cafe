import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

/** Meeple in an accent tile + the wordmark. The only place the logo is drawn. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <Link to="/" className={cn('site-brand', className)} aria-label="Board Game Cafe หน้าหลัก">
      <span className="site-brand-mark" aria-hidden>
        <svg viewBox="0 0 24 24">
          <path d="M12 2.5a3.4 3.4 0 0 0-3.3 4.2C5.6 7.6 2.5 9.4 2.5 11.4c0 1.3 1.6 1.7 3.6 1.5L4 21.5h6l2-4.2 2 4.2h6l-2.1-8.6c2 .2 3.6-.2 3.6-1.5 0-2-3.1-3.8-6.2-4.7A3.4 3.4 0 0 0 12 2.5Z" />
        </svg>
      </span>
      <span className="site-brand-name">Board Game Cafe</span>
    </Link>
  );
}
