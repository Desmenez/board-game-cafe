import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type SelectHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Label } from './Label';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  requiredMark?: boolean;
}

type Item = { value: string; label: string; disabled: boolean; group: string | null };

type Placement = {
  left: number;
  width: number;
  maxHeight: number;
  /** Opens upward when there is more room above the trigger. */
  above: boolean;
  /** Distance from the viewport edge the list is pinned to (top, or bottom when `above`). */
  offset: number;
};

const LIST_GAP = 6;
const LIST_MAX_HEIGHT = 320;
const VIEWPORT_MARGIN = 8;

function readItems(select: HTMLSelectElement): Item[] {
  return Array.from(select.options, (option) => {
    const group = option.parentElement instanceof HTMLOptGroupElement ? option.parentElement : null;
    return {
      value: option.value,
      label: option.label || option.text,
      disabled: option.disabled || Boolean(group?.disabled),
      group: group?.label ?? null,
    };
  });
}

function sameItems(a: Item[], b: Item[]): boolean {
  return (
    a.length === b.length &&
    a.every((item, i) => {
      const other = b[i]!;
      return (
        item.value === other.value &&
        item.label === other.label &&
        item.disabled === other.disabled &&
        item.group === other.group
      );
    })
  );
}

function placeList(trigger: HTMLElement): Placement {
  const rect = trigger.getBoundingClientRect();
  const below = window.innerHeight - rect.bottom - LIST_GAP - VIEWPORT_MARGIN;
  const aboveRoom = rect.top - LIST_GAP - VIEWPORT_MARGIN;
  const above = below < 160 && aboveRoom > below;
  const width = Math.min(rect.width, window.innerWidth - VIEWPORT_MARGIN * 2);
  return {
    left: Math.max(
      VIEWPORT_MARGIN,
      Math.min(rect.left, window.innerWidth - VIEWPORT_MARGIN - width),
    ),
    width,
    maxHeight: Math.max(120, Math.min(LIST_MAX_HEIGHT, above ? aboveRoom : below)),
    above,
    offset: above ? window.innerHeight - rect.top + LIST_GAP : rect.bottom + LIST_GAP,
  };
}

/**
 * Drop-in for a native `<select>`: same props, `<option>` / `<optgroup>` children and
 * `onChange` event. The real `<select>` stays in the DOM (hidden) as the source of truth,
 * so refs, forms and controlled values behave as before; what the player sees is a button
 * and an animated list drawn by the app instead of the browser's own menu.
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, id, label, hint, error, requiredMark, required, children, disabled, ...props },
  ref,
) {
  const uid = useId();
  const selectId = id ?? uid;
  const listId = `${selectId}-list`;

  const nativeRef = useRef<HTMLSelectElement>(null);
  useImperativeHandle(ref, () => nativeRef.current as HTMLSelectElement, []);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typeahead = useRef({ text: '', at: 0 });

  const [items, setItems] = useState<Item[]>([]);
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const [, resync] = useState(0);

  // Mirror the native select after every render: children and the controlled value both
  // land there first. No dependency list on purpose — both setters bail out when nothing
  // changed, so this cannot loop.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const select = nativeRef.current;
    if (!select) return;
    const next = readItems(select);
    setItems((prev) => (sameItems(prev, next) ? prev : next));
    setValue(select.value);
  });

  const selectedIndex = items.findIndex((item) => item.value === value);
  const selected = selectedIndex >= 0 ? items[selectedIndex] : undefined;

  const close = useCallback(() => {
    setOpen(false);
    setActive(-1);
  }, []);

  const openList = useCallback(
    (preferred?: number) => {
      if (disabled || !triggerRef.current || items.length === 0) return;
      setPlacement(placeList(triggerRef.current));
      const start = preferred ?? selectedIndex;
      setActive(
        start >= 0 && !items[start]?.disabled ? start : items.findIndex((i) => !i.disabled),
      );
      setOpen(true);
    },
    [disabled, items, selectedIndex],
  );

  const choose = useCallback(
    (index: number) => {
      const item = items[index];
      const select = nativeRef.current;
      if (!item || item.disabled || !select) return;
      close();
      triggerRef.current?.focus();
      if (select.value === item.value) return;
      // Go through the native select so the caller's `onChange` receives a real event.
      const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set;
      setter?.call(select, item.value);
      select.dispatchEvent(new Event('change', { bubbles: true }));
      // A controlled select whose owner ignored the change snaps back: read it again.
      resync((n) => n + 1);
    },
    [close, items],
  );

  const move = useCallback(
    (from: number, step: 1 | -1) => {
      for (let i = from + step; i >= 0 && i < items.length; i += step) {
        if (!items[i]!.disabled) return i;
      }
      return from;
    },
    [items],
  );

  // Keep the list glued to its trigger, and fold it when the player presses elsewhere.
  useEffect(() => {
    if (!open) return;
    const reposition = () => {
      if (triggerRef.current) setPlacement(placeList(triggerRef.current));
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || listRef.current?.contains(target)) return;
      close();
    };
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [open, close]);

  useEffect(() => {
    if (!open || active < 0) return;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  useEffect(() => {
    if (disabled) close();
  }, [disabled, close]);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const { key } = event;
    if (!open) {
      if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || key === ' ') {
        event.preventDefault();
        openList();
      }
      return;
    }
    if (key === 'Escape') {
      // Only the list closes — not a dialog this select may sit in.
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (key === 'Tab') {
      close();
    } else if (key === 'ArrowDown') {
      event.preventDefault();
      setActive((i) => move(i, 1));
    } else if (key === 'ArrowUp') {
      event.preventDefault();
      setActive((i) => move(i, -1));
    } else if (key === 'Home') {
      event.preventDefault();
      setActive(move(-1, 1));
    } else if (key === 'End') {
      event.preventDefault();
      setActive(move(items.length, -1));
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      if (active >= 0) choose(active);
    } else if (key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const now = Date.now();
      const state = typeahead.current;
      state.text = (now - state.at > 600 ? '' : state.text) + key.toLowerCase();
      state.at = now;
      const hit = items.findIndex(
        (item) => !item.disabled && item.label.toLowerCase().startsWith(state.text),
      );
      if (hit >= 0) setActive(hit);
    }
  };

  const describedBy =
    [hint && !error ? `${selectId}-hint` : '', error ? `${selectId}-err` : '']
      .filter(Boolean)
      .join(' ') || undefined;

  const listStyle: CSSProperties | undefined = placement
    ? {
        left: placement.left,
        width: placement.width,
        maxHeight: placement.maxHeight,
        ...(placement.above ? { bottom: placement.offset } : { top: placement.offset }),
      }
    : undefined;

  const control = (
    <span className="ui-select" data-open={open || undefined}>
      <button
        ref={triggerRef}
        type="button"
        id={selectId}
        className={cn('input', 'select', 'ui-select__trigger', className)}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        aria-label={props['aria-label']}
        aria-labelledby={props['aria-labelledby']}
        disabled={disabled}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onKeyDown}
      >
        <span className="ui-select__value">{selected?.label ?? ''}</span>
        <ChevronDown className="ui-select__chevron" size={16} aria-hidden />
      </button>
      <select
        {...props}
        ref={nativeRef}
        className="ui-select__native"
        tabIndex={-1}
        aria-hidden
        aria-label={undefined}
        aria-labelledby={undefined}
        required={required}
        disabled={disabled}
      >
        {children}
      </select>
      {open && placement
        ? createPortal(
            <ul
              ref={listRef}
              id={listId}
              className="ui-select__list"
              role="listbox"
              data-above={placement.above || undefined}
              style={listStyle}
              // The list lives in a portal; keep its clicks from reaching dialog backdrops.
              onClick={(event) => event.stopPropagation()}
              // Focus stays on the trigger so keyboard and focus traps keep working.
              onMouseDown={(event) => event.preventDefault()}
            >
              {items.map((item, index) => {
                const startsGroup = item.group !== null && item.group !== items[index - 1]?.group;
                return (
                  <li key={`${index}:${item.value}`} role="presentation">
                    {startsGroup ? (
                      <div className="ui-select__group" role="presentation">
                        {item.group}
                      </div>
                    ) : null}
                    <div
                      id={`${listId}-${index}`}
                      className="ui-select__option"
                      role="option"
                      data-index={index}
                      data-active={index === active || undefined}
                      aria-selected={index === selectedIndex}
                      aria-disabled={item.disabled || undefined}
                      style={{ '--ui-select-i': Math.min(index, 8) } as CSSProperties}
                      onPointerMove={() => {
                        if (!item.disabled && active !== index) setActive(index);
                      }}
                      onClick={() => choose(index)}
                    >
                      <span className="ui-select__option-label">{item.label}</span>
                      {index === selectedIndex ? (
                        <Check className="ui-select__check" size={16} aria-hidden />
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>,
            document.body,
          )
        : null}
    </span>
  );

  if (!label && !hint && !error) {
    return control;
  }

  return (
    <div className="ui-field">
      {label ? (
        <Label htmlFor={selectId} required={requiredMark}>
          {label}
        </Label>
      ) : null}
      {control}
      {hint && !error ? (
        <p id={`${selectId}-hint`} className="ui-hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${selectId}-err`} className="ui-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
});
