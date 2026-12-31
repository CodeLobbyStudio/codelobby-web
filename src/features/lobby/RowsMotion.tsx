import { Component, createRef } from 'react';
import type { ReactNode } from 'react';
import {
  flowElements,
  keepPlace,
  measureFlow,
  measureFrames,
  playFlow,
  type FlowTops,
  type FrameHeights,
} from './flowMotion';

/** What goes is out of sight before what is under it has come up to its place. */
const outTiming: KeyframeAnimationOptions = {
  duration: 140,
  easing: 'ease-out',
  fill: 'forwards',
};
const inTiming: KeyframeAnimationOptions = {
  duration: 300,
  delay: 40,
  easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
  fill: 'backwards',
};

type Snapshot = {
  tops: FlowTops;
  frames: FrameHeights;
  boxes: Map<HTMLElement, DOMRect>;
  scroll: number;
};

/**
 * A list some rows of which go or come at once (a search, a copy, a deletion, another page). Nothing jumps: what goes
 * fades where it was, what stays slides to its new place, what comes fades in there, and the panel's bottom edge with
 * all that is under it goes along (flowMotion). Put at the end of the list's children; `rows` changes with what the
 * list shows. Asked for another change meanwhile, everything goes on from where it is drawn.
 */
export class RowsMotion extends Component<{
  rows: string;
  children: ReactNode;
}> {
  private end = createRef<HTMLSpanElement>();

  getSnapshotBeforeUpdate(previous: { rows: string }): Snapshot | null {
    if (previous.rows === this.props.rows) return null;
    const list = this.end.current?.parentElement ?? null;
    const tops = measureFlow(list);
    if (!tops || !list) return null;
    const boxes = new Map<HTMLElement, DOMRect>();
    for (const element of tops.keys())
      boxes.set(element, element.getBoundingClientRect());
    return {
      tops,
      frames: measureFrames(list),
      boxes,
      scroll: document.scrollingElement?.scrollTop ?? 0,
    };
  }

  componentDidUpdate(
    _previous: unknown,
    _state: unknown,
    snapshot: Snapshot | null,
  ) {
    const list = this.end.current?.parentElement;
    if (!snapshot || !list) return;
    const page = document.scrollingElement;
    // Shorter, the page was pulled up to its new end: it stays where it was, with room left under the panel.
    if (page && page.scrollTop !== snapshot.scroll) {
      keepPlace(0, snapshot.scroll);
      page.scrollTo({ top: snapshot.scroll, behavior: 'instant' });
    }
    playFlow(list, snapshot.tops, undefined, snapshot.frames);
    for (const [element, box] of snapshot.boxes)
      if (!element.isConnected) leave(element, box, list);
    for (const element of flowElements(list))
      if (!snapshot.tops.has(element) && !element.hasAttribute('data-gone'))
        element.animate(
          [
            { opacity: 0, transform: 'translateY(-0.375rem)' },
            { opacity: 1, transform: 'none' },
          ],
          inTiming,
        );
  }

  render() {
    return (
      <>
        {this.props.children}
        <span ref={this.end} hidden />
      </>
    );
  }
}

/** A picture of what is gone fades where it stood; nobody can come to it any more. */
function leave(element: HTMLElement, box: DOMRect, list: HTMLElement) {
  if (box.bottom < 0 || box.top > window.innerHeight || !box.height) return;
  const ghost = element.cloneNode(true) as HTMLElement;
  for (const named of [ghost, ...ghost.querySelectorAll('[id]')])
    named.removeAttribute('id');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.setAttribute('data-gone', '');
  ghost.inert = true;
  Object.assign(ghost.style, {
    position: 'absolute',
    insetBlockStart: '0',
    insetInlineStart: '0',
    width: `${box.width}px`,
    margin: '0',
    pointerEvents: 'none',
    // Not coming in once more: some rows do as they are made.
    animation: 'none',
  });
  list.append(ghost);
  const now = ghost.getBoundingClientRect();
  ghost.style.translate = `${box.left - now.left}px ${box.top - now.top}px`;
  const going = ghost.animate([{ opacity: 1 }, { opacity: 0 }], outTiming);
  const away = () => ghost.remove();
  going.addEventListener('finish', away);
  going.addEventListener('cancel', away);
}
