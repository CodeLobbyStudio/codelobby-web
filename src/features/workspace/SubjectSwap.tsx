import { Component, type RefObject } from 'react';
import { motionReduced } from './panelFold';
import {
  appear,
  comeIn,
  goOut,
  placeGhost,
  resize,
  shoot,
  swapTiming,
  type Shot,
} from './swapMotion';

/*
 * Another subject (another submitted solution) in the same workspace. What is the same for both
 * stands still: the frame around the words, labels like "Nr indeksu", an unchanged verdict, the
 * tabs, the tree, the description. Only what differs changes, everything at once:
 *   data-swap="…"      a word or a line: the old one leaves, then the new one comes to its place;
 *   data-swap-box="…"  a badge around such words: it stays, and only its colour and width go over.
 * The code changes the same way.
 */

type Props = {
  /** The card with the code; the words are looked for in its whole workspace. */
  card: RefObject<HTMLElement | null>;
  subject?: string | number;
  code?: string;
};
type Before = {
  /** How tall the header was. */
  height?: number;
  words: Map<string, { shot: Shot; box?: string }>;
  boxes: Map<string, Shot>;
};

/** Stepping on sooner than this, the host is looking for someone: each one shows at once. */
const hurry = 400;

export class SubjectSwap extends Component<Props> {
  private motions = new Set<Animation>();
  private ghosts = new Set<Element>();
  private last = -Infinity;

  getSnapshotBeforeUpdate(previous: Props): Before | null {
    if (previous.subject === this.props.subject) return null;
    const now = performance.now();
    const hurried = now - this.last < hurry;
    this.last = now;
    this.settle();
    if (hurried || motionReduced()) return null;
    return {
      height: this.header()?.offsetHeight,
      words: new Map(
        this.marked('swap').map(([name, word]) => [
          name,
          { shot: shoot(word), box: boxOf(word)?.dataset.swapBox },
        ]),
      ),
      boxes: new Map(
        this.marked('swapBox').map(([name, box]) => [name, shoot(box)]),
      ),
    };
  }

  componentDidUpdate(previous: Props, _state: unknown, before: Before | null) {
    if (!before) return;
    if (this.props.code !== previous.code) this.swapCode();
    // On a phone a longer name takes another line and everything under it moves: the old words
    // would lie on other things, so the new ones only come in.
    if (this.header()?.offsetHeight !== before.height) {
      for (const [name, word] of this.marked('swap'))
        if (before.words.get(name)?.shot.text !== word.textContent)
          this.play(word, appear);
      return;
    }
    // Badges that come, go or move whole, with their words.
    const whole = new Set<string>();
    for (const [name, box] of this.marked('swapBox')) {
      const old = before.boxes.get(name);
      before.boxes.delete(name);
      if (!old) {
        whole.add(name);
        this.play(box, comeIn);
        continue;
      }
      const rect = box.getBoundingClientRect();
      const { backgroundColor } = getComputedStyle(box);
      const from = old.look.style.getPropertyValue('background-color');
      const sameColor = from === backgroundColor;
      const sameWidth = Math.abs(old.rect.width - rect.width) < 0.5;
      const inPlace =
        Math.abs(old.rect.top - rect.top) < 0.5 &&
        Math.abs(old.rect.right - rect.right) < 0.5;
      if (inPlace) {
        if (!sameColor)
          this.play(box, [{ backgroundColor: from }, { backgroundColor }]);
        if (!sameWidth) this.play(box, resize(old.rect.width, rect.width));
        continue;
      }
      whole.add(name);
      this.leave(old);
      this.play(box, comeIn);
    }
    for (const [name, old] of before.boxes) {
      whole.add(name);
      this.leave(old);
    }

    for (const [name, word] of this.marked('swap')) {
      const old = before.words.get(name);
      before.words.delete(name);
      const box = boxOf(word)?.dataset.swapBox;
      if (box && whole.has(box)) continue;
      if (old?.shot.text === word.textContent) continue;
      if (old) this.leave(old.shot);
      this.play(word, comeIn);
    }
    for (const { shot, box } of before.words.values())
      if (!box || !whole.has(box)) this.leave(shot);
  }

  componentWillUnmount() {
    this.settle();
  }

  private header() {
    return this.props.card.current
      ?.closest('.workspace-ide')
      ?.querySelector<HTMLElement>('.workspace-toolbar');
  }

  private marked(kind: 'swap' | 'swapBox'): [string, HTMLElement][] {
    const found = this.props.card.current
      ?.closest('.workspace-ide')
      ?.querySelectorAll<HTMLElement>(
        kind === 'swap' ? '[data-swap]' : '[data-swap-box]',
      );
    return [...(found ?? [])].map((element) => [
      element.dataset[kind] ?? '',
      element,
    ]);
  }

  private play(element: HTMLElement, frames: Keyframe[]) {
    if (typeof element.animate !== 'function') return undefined;
    const motion = element.animate(frames, swapTiming);
    this.motions.add(motion);
    motion.onfinish = () => this.motions.delete(motion);
    return motion;
  }

  /** A copy of the old content, gone when it has left. */
  private fade(ghost: HTMLElement) {
    const motion = this.play(ghost, goOut);
    if (!motion) return ghost.remove();
    this.ghosts.add(ghost);
    motion.onfinish = () => {
      this.motions.delete(motion);
      this.ghosts.delete(ghost);
      ghost.remove();
    };
  }

  private leave(shot: Shot) {
    if (typeof shot.look.animate === 'function') this.fade(placeGhost(shot));
  }

  private swapCode() {
    const lines = this.props.card.current?.querySelector<HTMLElement>(
      '.workspace-editor .view-lines',
    );
    if (!lines || typeof lines.animate !== 'function') return;
    // Monaco shows the new text a frame later: the old lines stay in a copy.
    const ghost = lines.cloneNode(true) as HTMLElement;
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.setProperty('pointer-events', 'none');
    lines.after(ghost);
    this.fade(ghost);
    this.play(lines, comeIn);
  }

  /** Everything where it belongs, at once. */
  private settle() {
    for (const motion of this.motions) motion.cancel();
    for (const ghost of this.ghosts) ghost.remove();
    this.motions.clear();
    this.ghosts.clear();
  }

  render() {
    return null;
  }
}

function boxOf(word: HTMLElement) {
  return word.closest<HTMLElement>('[data-swap-box]') ?? undefined;
}
