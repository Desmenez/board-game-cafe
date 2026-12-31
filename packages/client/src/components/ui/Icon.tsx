import { useSyncExternalStore, type ComponentType } from 'react';
import UseAnimations from 'react-useanimations';
import type { Animation } from 'react-useanimations';
import uaArrowLeft from 'react-useanimations/lib/arrowLeft';
import uaArrowRight from 'react-useanimations/lib/arrowRight';
import uaBookOpen from 'react-useanimations/lib/bookOpen';
import uaCheck from 'react-useanimations/lib/check';
import uaChevronDown from 'react-useanimations/lib/chevronDown';
import uaChevronLeft from 'react-useanimations/lib/chevronLeft';
import uaChevronRight from 'react-useanimations/lib/chevronRight';
import uaCopy from 'react-useanimations/lib/copy';
import uaEdit from 'react-useanimations/lib/edit';
import uaGrid from 'react-useanimations/lib/grid';
import uaHeart from 'react-useanimations/lib/heart';
import uaInfo from 'react-useanimations/lib/info';
import uaLoading from 'react-useanimations/lib/loading';
import uaLock from 'react-useanimations/lib/lock';
import uaLogIn from 'react-useanimations/lib/logIn';
import uaLogOut from 'react-useanimations/lib/logOut';
import uaMenu from 'react-useanimations/lib/menu';
import uaRefresh from 'react-useanimations/lib/refresh';
import uaRotateCcw from 'react-useanimations/lib/rotateCcw';
import uaStar from 'react-useanimations/lib/star';
import uaTrash from 'react-useanimations/lib/trash2';
import uaUser from 'react-useanimations/lib/user';
import uaUserCheck from 'react-useanimations/lib/userCheck';
import uaUserPlus from 'react-useanimations/lib/userPlus';
import uaUsers from 'react-useanimations/lib/users';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BellOff,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crown,
  Dices,
  DoorOpen,
  Gamepad2,
  Heart,
  History,
  Info,
  LayoutGrid,
  LoaderCircle,
  Lock,
  LogIn,
  LogOut,
  Menu,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Star,
  Trash2,
  Trophy,
  Unplug,
  User,
  UserCheck,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  WifiOff,
  X,
  type LucideProps,
} from 'lucide-react';
import { cn } from '../../utils/cn';

/**
 * The one place the app gets icons from. Call sites name an icon; this file decides
 * whether it is an animated useAnimations icon or a static lucide glyph.
 *
 * - Animated (useAnimations) where the set has a real match: navigation, toggles,
 *   loading and other site chrome.
 * - Static (lucide) for everything the animated set does not cover, mostly
 *   game-themed glyphs (trophy, crown, dice, …). Both sets share the Feather
 *   stroke style, so they read as one family.
 *
 * When the user prefers reduced motion every icon renders as the static glyph.
 */
type Entry = { glyph: ComponentType<LucideProps>; motion?: Animation };

const ICONS = {
  arrowLeft: { glyph: ArrowLeft, motion: uaArrowLeft },
  arrowRight: { glyph: ArrowRight, motion: uaArrowRight },
  bell: { glyph: Bell },
  bellOff: { glyph: BellOff },
  book: { glyph: BookOpen, motion: uaBookOpen },
  check: { glyph: Check, motion: uaCheck },
  chevronDown: { glyph: ChevronDown, motion: uaChevronDown },
  chevronLeft: { glyph: ChevronLeft, motion: uaChevronLeft },
  chevronRight: { glyph: ChevronRight, motion: uaChevronRight },
  close: { glyph: X },
  copy: { glyph: Copy, motion: uaCopy },
  crown: { glyph: Crown },
  dice: { glyph: Dices },
  door: { glyph: DoorOpen },
  edit: { glyph: Pencil, motion: uaEdit },
  gamepad: { glyph: Gamepad2 },
  grid: { glyph: LayoutGrid, motion: uaGrid },
  heart: { glyph: Heart, motion: uaHeart },
  history: { glyph: History },
  info: { glyph: Info, motion: uaInfo },
  loading: { glyph: LoaderCircle, motion: uaLoading },
  lock: { glyph: Lock, motion: uaLock },
  logIn: { glyph: LogIn, motion: uaLogIn },
  logOut: { glyph: LogOut, motion: uaLogOut },
  menu: { glyph: Menu, motion: uaMenu },
  play: { glyph: Play },
  plus: { glyph: Plus },
  refresh: { glyph: RefreshCw, motion: uaRefresh },
  restart: { glyph: RotateCcw, motion: uaRotateCcw },
  search: { glyph: Search },
  star: { glyph: Star, motion: uaStar },
  trash: { glyph: Trash2, motion: uaTrash },
  trophy: { glyph: Trophy },
  unplug: { glyph: Unplug },
  user: { glyph: User, motion: uaUser },
  userCheck: { glyph: UserCheck, motion: uaUserCheck },
  userPlus: { glyph: UserPlus, motion: uaUserPlus },
  users: { glyph: Users, motion: uaUsers },
  volume: { glyph: Volume2 },
  volumeOff: { glyph: VolumeX },
  wifiOff: { glyph: WifiOff },
} satisfies Record<string, Entry>;

export type IconName = keyof typeof ICONS;

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
}

export interface IconProps {
  name: IconName;
  /** Pixels. Default 20. */
  size?: number;
  className?: string;
  /** Set to `false` to force the static glyph (dense lists, inside running text). */
  animated?: boolean;
  /** For toggle icons (menu, heart, star, lock): `true` shows the end state. */
  active?: boolean;
  /** Give a label only when the icon stands alone; otherwise it is decorative. */
  label?: string;
  /** Spin the static glyph; used as the reduced-motion-safe loading fallback. */
  spin?: boolean;
}

export function Icon({
  name,
  size = 20,
  className,
  animated = true,
  active,
  label,
  spin,
}: IconProps) {
  const reducedMotion = usePrefersReducedMotion();
  const entry: Entry = ICONS[name];
  const a11y = label
    ? ({ role: 'img', 'aria-label': label } as const)
    : ({ 'aria-hidden': true } as const);

  if (entry.motion && animated && !reducedMotion) {
    return (
      <UseAnimations
        animation={entry.motion}
        size={size}
        active={active}
        className={cn('inline-flex shrink-0', className)}
        {...a11y}
      />
    );
  }

  const Glyph = entry.glyph;
  return (
    <Glyph
      size={size}
      className={cn('shrink-0', spin && !reducedMotion && 'animate-spin', className)}
      {...a11y}
    />
  );
}
