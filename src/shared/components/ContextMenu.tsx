import { useId, useLayoutEffect, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { Icon } from './Icon';

export type ContextMenuItem =
  | {
      id: string;
      label: string;
      /** What choosing it means, in a quiet line under the label. */
      hint?: string;
      icon?: string;
      danger?: boolean;
      disabled?: boolean;
      /** One of a choice (a radio item): the chosen one is ticked. */
      checked?: boolean;
      /** The key that does the same, shown at the end (e.g. F2). */
      shortcut?: string;
      /** A word for styling the item's icon (data-tone), e.g. the file role it sets. */
      tone?: string;
    }
  | { heading: string }
  | 'separator';

// The top layer where the Popover API exists; elsewhere the menu is just fixed.
const popover =
  typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype
    ? 'manual'
    : undefined;

/**
 * A menu at the pointer (or under the element it was opened from with the
 * keyboard), like a right-click menu in an IDE. It sits in the top layer,
 * moves focus to its first item, follows the arrow keys and closes on Escape,
 * Tab, a click elsewhere, scrolling or resizing. `onClose(true)` asks the
 * caller to give focus back to where the menu was opened; so does choosing an
 * item, before what it does (which may move the focus on).
 */
export function ContextMenu({
  label,
  x,
  y,
  items,
  opener,
  onSelect,
  onClose,
}: {
  label: string;
  x: number;
  y: number;
  items: ContextMenuItem[];
  /** The button that opened it: a press on it leaves closing to the button's own click. */
  opener?: HTMLElement;
  onSelect: (id: string) => void;
  onClose: (returnFocus: boolean) => void;
}) {
  const menu = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  const hintId = useId();

  useLayoutEffect(() => {
    close.current = onClose;
  });

  useLayoutEffect(() => {
    const element = menu.current;
    if (!element) return;
    element.showPopover?.();
    // Keep the whole menu in the window.
    const margin = 8;
    const { width, height } = element.getBoundingClientRect();
    // No room beside what opened it (a phone): under it, ending where it ends, not at the window's very edge.
    const edge = opener?.getBoundingClientRect().right ?? window.innerWidth;
    const left =
      x + width + margin > window.innerWidth
        ? Math.min(edge, window.innerWidth - margin) - width
        : x;
    const top = Math.min(y, window.innerHeight - height - margin);
    element.style.left = `${Math.max(margin, left)}px`;
    element.style.top = `${Math.max(margin, top)}px`;
    // A menu that is one choice starts at the chosen item, any other at its first.
    const first = element.querySelector<HTMLElement>(
      '[role^="menuitem"]:not(:disabled)',
    );
    const chosen =
      first?.role === 'menuitemradio' &&
      element.querySelector<HTMLElement>(
        '[aria-checked="true"]:not(:disabled)',
      );
    (chosen || first)?.focus();

    const outside = (event: Event) => {
      const target = event.target as Node;
      if (!element.contains(target) && !opener?.contains(target))
        close.current(false);
    };
    const dismiss = () => close.current(false);
    // A menu taller than the window scrolls in itself: that does not close it.
    const scrolled = (event: Event) => {
      if (!element.contains(event.target as Node)) dismiss();
    };
    document.addEventListener('pointerdown', outside, true);
    window.addEventListener('resize', dismiss);
    window.addEventListener('scroll', scrolled, true);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('resize', dismiss);
      window.removeEventListener('scroll', scrolled, true);
    };
  }, [x, y, opener]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const element = menu.current;
    if (!element) return;
    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      close.current(true);
      return;
    }
    const enabled = Array.from(
      element.querySelectorAll<HTMLElement>(
        '[role^="menuitem"]:not(:disabled)',
      ),
    );
    const index = enabled.indexOf(document.activeElement as HTMLElement);
    const next: Record<string, number> = {
      ArrowDown: (index + 1) % enabled.length,
      ArrowUp: (index - 1 + enabled.length) % enabled.length,
      Home: 0,
      End: enabled.length - 1,
    };
    if (event.key in next && enabled.length) {
      event.preventDefault();
      enabled[next[event.key]].focus();
    }
  }

  return (
    <div
      ref={menu}
      className="context-menu"
      popover={popover}
      role="menu"
      aria-label={label}
      onKeyDown={onKeyDown}
      onContextMenu={(event) => event.preventDefault()}
    >
      {items.map((item, index) =>
        item === 'separator' ? (
          <div
            key={'separator' + index}
            className="context-menu-separator"
            role="separator"
          />
        ) : 'heading' in item ? (
          <div
            key={'heading' + index}
            className="context-menu-heading"
            role="presentation"
          >
            {item.heading}
          </div>
        ) : (
          <button
            key={item.id}
            type="button"
            role={item.checked === undefined ? 'menuitem' : 'menuitemradio'}
            aria-checked={item.checked}
            aria-label={item.hint && item.label}
            aria-describedby={item.hint && hintId + item.id}
            data-tone={item.tone}
            tabIndex={-1}
            className={
              item.danger ? 'context-menu-item is-danger' : 'context-menu-item'
            }
            disabled={item.disabled}
            // The item under the pointer is the focused one, as in native menus.
            onPointerMove={(event) => event.currentTarget.focus()}
            onClick={() => {
              close.current(true);
              onSelect(item.id);
            }}
          >
            {item.icon && <Icon name={item.icon} />}
            <span className="context-menu-label">
              {item.label}
              {item.hint && <small id={hintId + item.id}>{item.hint}</small>}
            </span>
            {item.shortcut && (
              <kbd className="context-menu-shortcut">{item.shortcut}</kbd>
            )}
            {item.checked && (
              <Icon name="check" className="context-menu-check" />
            )}
          </button>
        ),
      )}
    </div>
  );
}
