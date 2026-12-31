import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import { cn } from '../../utils/cn';
import { BrandMark } from './BrandMark';

interface Props {
  /** Controls on the right: notifications, sign-in, profile. */
  actions?: ReactNode;
  /** `overlay` floats over a billboard; `bar` sits in the page flow. */
  variant?: 'overlay' | 'bar';
}

/** Top navigation shared by every site page (not shown inside a game). */
export function SiteNav({ actions, variant = 'bar' }: Props) {
  const { user } = useAuth();
  const link = ({ isActive }: { isActive: boolean }) =>
    cn('site-nav-link', isActive && 'is-active');
  return (
    <header className={cn('site-nav', variant === 'overlay' && 'site-nav--overlay')}>
      <BrandMark />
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
      {actions ? <div className="site-nav-actions">{actions}</div> : null}
    </header>
  );
}
