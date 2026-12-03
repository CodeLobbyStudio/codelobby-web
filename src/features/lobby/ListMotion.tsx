import { Component, createRef } from 'react';
import type { ReactNode } from 'react';
import {
  enterKeyframes as riseKeyframes,
  enterTiming,
  measureFlow,
  measureFrames,
  playFlow,
  type FlowTops,
  type FrameHeights,
} from './flowMotion';

/*
 * Lista, w której nowa pozycja wyłania się w swoim miejscu, a wszystko pod
 * nią (kolejne pozycje, karty, sekcje) płynnie zjeżdża, robiąc jej miejsce;
 * po usunięciu pozycji wszystko płynnie podjeżdża (ruch z flowMotion). Dolna
 * krawędź ramek wokół listy (karta, sekcja) jedzie razem z nimi.
 *
 * Pozycje listy to dzieci z atrybutem data-motion-id równym ich id. Inne
 * nowe dzieci listy (nagłówek tabeli przy pierwszej pozycji) wchodzą razem z
 * nią.
 */

function sameIds(a: readonly number[], b: readonly number[]) {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}

type Props = {
  ids: readonly number[];
  /** How a new item comes in (default: it rises into place). */
  enter?: Keyframe[];
  children: ReactNode;
};
type Snapshot = { tops: FlowTops; frames: FrameHeights };

export class ListMotion extends Component<Props> {
  private end = createRef<HTMLSpanElement>();

  getSnapshotBeforeUpdate(previous: Props): Snapshot | null {
    if (sameIds(previous.ids, this.props.ids)) return null;
    const list = this.end.current?.parentElement ?? null;
    const tops = measureFlow(list);
    return tops && list ? { tops, frames: measureFrames(list) } : null;
  }

  componentDidUpdate(
    previous: Props,
    _state: unknown,
    snapshot: Snapshot | null,
  ) {
    const list = this.end.current?.parentElement;
    if (!snapshot || !list) return;
    playFlow(list, snapshot.tops, undefined, snapshot.frames);

    const enter = this.props.enter ?? riseKeyframes;
    const added = this.props.ids.filter((id) => !previous.ids.includes(id));
    for (const id of added) {
      const item = list.querySelector(`:scope > [data-motion-id="${id}"]`);
      item?.animate(enter, enterTiming);
    }
    // Shown with the first item (a table's header): it comes in with it.
    for (const child of Array.from(list.children)) {
      if (
        child instanceof HTMLElement &&
        child !== this.end.current &&
        !child.hasAttribute('data-motion-id') &&
        !snapshot.tops.has(child)
      ) {
        child.animate(enter, enterTiming);
      }
    }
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
