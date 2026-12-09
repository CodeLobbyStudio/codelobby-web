import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

type Tip = { text: string; shortcut?: string; x: number; y: number };

// IntelliJ waits a moment before the first tooltip; moving on to the next button
// shows that one's at once.
const showDelay = 700;
const reshowWindow = 600;
// Placed like IntelliJ's tooltips: at the mouse pointer, below the cursor.
const belowCursor = 20;

/**
 * Tooltips like IntelliJ's (New UI, dark): an element with data-tip inside
 * [data-ide-tips] (or with both) shows its text after a short wait at the mouse pointer, on
 * #323438 with rounded corners, and its keyboard shortcut (data-shortcut) in grey.
 * A click hides it until the pointer leaves the element.
 */
export function IdeTooltips() {
  const [tip, setTip] = useState<Tip | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let timer = 0;
    let target: HTMLElement | null = null;
    let clicked: HTMLElement | null = null;
    let point = { x: 0, y: 0 };
    let shown = false;
    let hiddenAt = -Infinity;

    const close = () => {
      window.clearTimeout(timer);
      if (!shown) return;
      shown = false;
      hiddenAt = performance.now();
      setTip(null);
    };
    const show = () => {
      if (!target?.dataset.tip) return;
      shown = true;
      setTip({
        text: target.dataset.tip,
        shortcut: target.dataset.shortcut,
        x: point.x,
        y: point.y + belowCursor,
      });
    };
    const over = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const element =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>(
              '[data-ide-tips] [data-tip], [data-ide-tips][data-tip]',
            )
          : null;
      if (element === target) return;
      close();
      target = element;
      if (!element || element === clicked) return;
      point = { x: event.clientX, y: event.clientY };
      timer = window.setTimeout(
        show,
        performance.now() - hiddenAt < reshowWindow ? 0 : showDelay,
      );
    };
    const move = (event: PointerEvent) => {
      if (target && !shown) point = { x: event.clientX, y: event.clientY };
    };
    const out = (event: PointerEvent) => {
      if (!target) return;
      const next = event.relatedTarget;
      if (next instanceof Node && target.contains(next)) return;
      close();
      if (clicked === target) clicked = null;
      target = null;
    };
    const press = () => {
      clicked = target;
      close();
    };
    const dismiss = () => {
      close();
      target = null;
    };

    document.addEventListener('pointerover', over);
    document.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerout', out);
    document.addEventListener('pointerdown', press, true);
    document.addEventListener('keydown', dismiss, true);
    document.addEventListener('wheel', dismiss, { passive: true });
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('pointerover', over);
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerout', out);
      document.removeEventListener('pointerdown', press, true);
      document.removeEventListener('keydown', dismiss, true);
      document.removeEventListener('wheel', dismiss);
    };
  }, []);

  // Kept inside the window: a tooltip near the right edge opens leftwards.
  useLayoutEffect(() => {
    const element = box.current;
    if (!tip || !element) return;
    const { width, height } = element.getBoundingClientRect();
    const left = Math.max(8, Math.min(tip.x, innerWidth - width - 8));
    const top =
      tip.y + height + 8 > innerHeight
        ? tip.y - belowCursor - height - 4
        : tip.y;
    element.style.setProperty('left', `${left}px`);
    element.style.setProperty('top', `${top}px`);
  }, [tip]);

  if (!tip) return null;
  return createPortal(
    <div
      ref={box}
      className="ide-tooltip"
      aria-hidden="true"
      style={{ left: tip.x, top: tip.y }}
    >
      <span>{tip.text}</span>
      {tip.shortcut && <kbd>{tip.shortcut}</kbd>}
    </div>,
    document.body,
  );
}
