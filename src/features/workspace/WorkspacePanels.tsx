import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';

const label = 'Szerokość opisu zadania';
/** The description's widest share of the window, in percent (as in workspace.css). */
const widest = 50;
/** Its narrowest width in rem (as in workspace.css): the text still reads well in it. */
const narrowest = 20;

/** The panels' width without the space around them; 0 where nothing is laid out. */
function widthOf(grid: HTMLElement) {
  const style = getComputedStyle(grid);
  return (
    grid.clientWidth -
    parseFloat(style.paddingLeft) -
    parseFloat(style.paddingRight)
  );
}

/**
 * The editor's two columns: the task's description on the left, the project with its code (and the
 * Run panel under it) on the right. The description opens as wide as this task reads best; the
 * border between them can be dragged or moved with the arrow keys. A double click, and hiding the
 * description and showing it again, bring the best width back.
 */
export function WorkspacePanels({
  brief: description,
  editor,
  bestWidth,
  task,
  collapsed = false,
}: {
  brief: ReactNode;
  editor: ReactNode;
  /** The description's best width in rem, as in the preview in the task creator. */
  bestWidth: number;
  /** What the description is of: another one opens in its own best width. */
  task: string;
  /** The description is folded into a narrow strip; its border cannot be dragged then. */
  collapsed?: boolean;
}) {
  /** The width the user dragged it to, in percent; null keeps the best one. */
  const [dragged, setDragged] = useState<number | null>(null);
  const [shown, setShown] = useState({ task, collapsed });
  if (shown.task !== task || shown.collapsed !== collapsed) {
    setShown({ task, collapsed });
    if (shown.task !== task || !collapsed) setDragged(null);
  }
  /** The best and the narrowest width as shares of the window, for the border's own values. */
  const [share, setShare] = useState({ best: 30, min: 18 });
  const size =
    dragged === null
      ? share.best
      : Math.min(widest, Math.max(share.min, dragged));
  const drag = useRef<{ start: number; size: number; span: number } | null>(
    null,
  );
  const grid = useRef<HTMLDivElement>(null);

  /** The description's share as it is on the screen, and the least it can have. */
  function measure() {
    const element = grid.current;
    const panel = element?.firstElementChild;
    const span = element ? widthOf(element) : 0;
    if (!element || !panel || !span) return undefined;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    return {
      span,
      now: (panel.getBoundingClientRect().width / span) * 100,
      min: Math.min(widest, ((narrowest * rem) / span) * 100),
    };
  }

  useLayoutEffect(() => {
    if (collapsed || dragged !== null) return;
    const update = () => {
      const measured = measure();
      if (!measured) return;
      const best = Math.min(widest, Math.round(measured.now));
      const min = Math.round(measured.min);
      setShare((current) =>
        current.best === best && current.min === min ? current : { best, min },
      );
    };
    // The browser tells once it has laid the page out anyway: asked for here, with the whole
    // editor just put on the page, it would have to do so at once and then again.
    const element = grid.current;
    const observer =
      element && typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            observer?.disconnect();
            update();
          })
        : undefined;
    if (observer) observer.observe(element!);
    else update();
    window.addEventListener('resize', update);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [collapsed, bestWidth, dragged]);

  return (
    <div
      ref={grid}
      className="workspace-ide-layout"
      data-brief-collapsed={collapsed || undefined}
      style={
        {
          '--task-description-panel': `${bestWidth}rem`,
          ...(dragged !== null && { '--workspace-brief-size': `${dragged}%` }),
        } as CSSProperties
      }
    >
      {description}
      <div
        className="workspace-divider workspace-divider--brief"
        role="separator"
        tabIndex={collapsed ? -1 : 0}
        aria-hidden={collapsed || undefined}
        aria-label={label}
        aria-orientation="vertical"
        aria-controls="workspace-brief-panel"
        aria-valuemin={share.min}
        aria-valuemax={widest}
        aria-valuenow={Math.round(size)}
        aria-valuetext={`${Math.round(size)}%`}
        onPointerDown={(event) => {
          const measured = measure();
          if (event.button !== 0 || !measured) return;
          drag.current = {
            start: event.clientX,
            size: measured.now,
            span: measured.span,
          };
          event.currentTarget.setPointerCapture(event.pointerId);
          event.currentTarget.focus({ preventScroll: true });
        }}
        onPointerMove={(event) => {
          const active = drag.current;
          if (!active || event.clientX === active.start) return;
          const moved = ((event.clientX - active.start) / active.span) * 100;
          setDragged(Math.min(widest, Math.max(0, active.size + moved)));
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
        onDoubleClick={() => setDragged(null)}
        onKeyDown={(event) => {
          const { now, min } = measure() ?? { now: size, min: share.min };
          const targets: Record<string, number> = {
            ArrowRight: now + 2,
            ArrowLeft: now - 2,
            Home: min,
            End: widest,
          };
          if (Object.hasOwn(targets, event.key)) {
            event.preventDefault();
            setDragged(Math.min(widest, Math.max(min, targets[event.key])));
          }
        }}
      />
      {editor}
    </div>
  );
}
