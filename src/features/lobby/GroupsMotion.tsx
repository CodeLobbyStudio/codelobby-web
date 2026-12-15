import { Component, createRef, type ReactNode } from 'react';
import {
  canAnimate,
  enterKeyframes,
  enterTiming,
  measureFrames,
  moveTiming,
  playFrames,
  type FrameHeights,
} from './flowMotion';

type Props = {
  /** Which row stands in which group: a change of it is what is shown as a move. */
  order: string;
  roles: 'both' | 'one';
  children: ReactNode;
};
type Snapshot = { tops: Map<string, number>; frames: FrameHeights };

/**
 * The groups of „Moje lobby” while the list changes by itself (a session has begun, or is over): its
 * row goes from its old place to the new one and the others make room, so it is seen where it went.
 * Everything that has its own place is marked with data-flow.
 */
export class GroupsMotion extends Component<Props> {
  private box = createRef<HTMLDivElement>();

  private places() {
    const box = this.box.current!;
    const top = box.getBoundingClientRect().top;
    return Array.from(
      box.querySelectorAll<HTMLElement>('[data-flow]'),
      (element) =>
        [
          element.dataset.flow!,
          element,
          element.getBoundingClientRect().top - top,
        ] as const,
    );
  }

  getSnapshotBeforeUpdate(previous: Props): Snapshot | null {
    const box = this.box.current;
    if (
      previous.order === this.props.order ||
      !box ||
      !canAnimate(box) ||
      // Coming from another page: that change shows the list, in its place at once.
      document.documentElement.classList.contains('page-transition')
    )
      return null;
    return {
      tops: new Map(this.places().map(([name, , top]) => [name, top])),
      frames: measureFrames(box),
    };
  }

  componentDidUpdate(_: Props, __: unknown, before: Snapshot | null) {
    if (!before) return;
    for (const [name, element, top] of this.places()) {
      const was = before.tops.get(name);
      if (was === undefined) element.animate(enterKeyframes, enterTiming);
      else if (Math.abs(was - top) >= 0.5)
        element.animate(
          [{ transform: `translateY(${was - top}px)` }, { transform: 'none' }],
          { ...moveTiming, duration: 520 },
        );
    }
    playFrames(before.frames, { ...moveTiming, duration: 520 });
  }

  render() {
    return (
      <div
        className="lobby-groups"
        data-roles={this.props.roles}
        ref={this.box}
      >
        {this.props.children}
      </div>
    );
  }
}
