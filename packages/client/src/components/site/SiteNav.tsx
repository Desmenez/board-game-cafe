import { useEffect, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import { cn } from '../../utils/cn';
import { BrandMark } from './BrandMark';

interface Props {
  /** Controls on the right: notifications, sign-in, profile. */
  actions?: ReactNode;
  /** `overlay` floats over a billboard; `bar` sits in the page flow. */
  variant?: 'overlay' | 'bar';
  /** Hide the page links, e.g. inside a room where leaving should be deliberate. */
  links?: boolean;
}

/** Top navigation shared by every site page (not shown inside a game). */
export function SiteNav({ actions, variant = 'bar', links = true }: Props) {
  const { user } = useAuth();
  const overlay = variant === 'overlay';
  const [scrolled, setScrolled] = useState(false);

  // The overlay nav is see-through over the billboard and turns solid once the page scrolls.
  useEffect(() => {
    if (!overlay) return;
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [overlay]);

  const link = ({ isActive }: { isActive: boolean }) =>
    cn('site-nav-link', isActive && 'is-active');
  return (
    <header
      className={cn(
        'site-nav',
        overlay && 'site-nav--overlay',
        overlay && scrolled && 'is-scrolled',
      )}
    >
      <BrandMark />
      {links ? (
        <nav className="site-nav-links" aria-label="เมนูหลัก">
          <NavLink to="/" end className={(state) => cn(link(state), 'site-nav-link--home')}>
            หน้าแรก
          </NavLink>
          <NavLink to="/games" className={link}>
            เกมทั้งหมด
          </NavLink>
          {user ? (
            <NavLink to="/history" className={link}>
              ประวัติ
            </NavLink>
          ) : null}
        </nav>
      ) : (
        <span className="site-nav-links" />
      )}
      {actions ? <div className="site-nav-actions">{actions}</div> : null}
    </header>
  );
}
