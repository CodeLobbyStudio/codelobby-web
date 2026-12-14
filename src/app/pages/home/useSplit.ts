import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from 'react';
import { followScroll, placeOf } from '../../../shared/pagePlace';
import { wantsStill } from './motion';

/** Where the edge waits for the page to be scrolled to it, in percent: a strip of the other day is seen. */
const first = 88;
/** For a person who asked for less motion it stands in the middle and scrolling leaves it alone. */
const still = 50;
/** Scrolling draws it aside from the moment this much of the picture has come up from below… */
const from = 0.58;
/** …to this much. In between it goes evenly: as far as the page does, never in a rush. */
const till = 1;
/** How softly the edge comes to where it is called: the steps of a mouse wheel melt into one glide. */
const softMs = 90;
/** A finger gone this far sideways pulls the edge. One going up or down scrolls the page. */
const pullPx = 6;
/** A finger that has hardly moved has tapped. */
const tapPx = 10;

const inWords = (value: number) => `Bez CodeLobby: ${value}% obrazu`;

const inside = (value: number, most: number) =>
  Math.min(most, Math.max(0, value));

/**
 * What stands on the edge, and where it is for an edge at `at` percent (the same as home.css has them
 * before the first move, in shares of the picture's width, so a window made wider needs nothing done).
 * Set on them, not as one variable on the picture: every element in it would be asked about that.
 */
const splitLayers: readonly [part: string, where: (at: number) => string][] = [
  ['.home-day[data-kind="grey"]', (at) => `${at - 100}%`],
  ['.home-day[data-kind="grey"] > .home-day-picture', (at) => `${100 - at}%`],
  ['.home-days-line', (at) => `${at}cqw`],
  ['.home-days-rail', (at) => `clamp(2.125rem, ${at}cqw, 100cqw - 2.125rem)`],
];

/** Where the edge of this picture stands now, in percent. */
export function edgeOf(box: Element | null | undefined) {
  const line = box?.querySelector<HTMLElement>('.home-days-line');
  return line?.style.translate ? parseFloat(line.style.translate) : first;
}

/** Where scrolling alone has the edge now. */
function byScroll(
  box: Element,
  scrollY = window.scrollY,
  windowHeight = window.innerHeight,
) {
  if (wantsStill()) return still;
  const { top, height } = placeOf(box);
  if (!height) return first;
  const come = (windowHeight + scrollY - top) / height;
  return first * (1 - inside((come - from) / (till - from), 1));
}

/**
 * The edge between the two days. It can be taken anywhere on the picture and at any height of the
 * page: with the mouse at once, with a finger as soon as it goes sideways, by a click or a tap, with
 * the arrow keys. It comes to the hand softly and then stays under it, also when the page is scrolled
 * meanwhile.
 *
 * Otherwise it goes with the page, down and up: grey comes in first, the edge is about half way as the
 * windows pass the middle of the screen, so both are read there, and the page ends in the full day. The page itself scrolls as always.
 * Let go of by hand, the edge goes on from that place at the same pace; once the picture has left the
 * screen, it starts anew.
 *
 * Moving it costs next to nothing, also on a slow computer: of the whole picture only the four layers
 * that stand on the edge are told to move (splitLayers), ready as they are, so nothing is measured,
 * painted or rendered anew. React hears of it once it has stopped.
 */
export function useSplit(box: RefObject<HTMLDivElement | null>, near: boolean) {
  const handle = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(() => (wantsStill() ? still : first));
  const layers = useRef<HTMLElement[]>(null);
  const motion = useRef({
    /** Where the edge is called to… */
    to: value,
    /** …how far from there it still is… */
    behind: 0,
    /** …and how far from its way with the page it was put by hand. */
    aside: 0,
    last: 0,
    frame: 0,
    /** The page, as it was last scrolled: its scroll and the window's height. */
    page: undefined as [number, number] | undefined,
  });
  const hold = useRef<{
    id: number;
    x: number;
    y: number;
    /** From the pointer to the middle of the handle, when it was taken off its middle. */
    offset: number;
    pulls: boolean;
    /** Where the picture lies: it does not move sideways, so it is measured once. */
    left: number;
    width: number;
  }>(null);

  const call = (to: number, softly: boolean) => {
    const { current } = motion;
    if (softly && !wantsStill()) current.behind += current.to - to;
    current.to = to;
  };
  /** The number a screen reader is told, at once; React gets it when the edge has stopped. */
  const told = useRef(value);
  const tell = () => {
    const now = Math.round(motion.current.to);
    if (now === told.current) return;
    told.current = now;
    handle.current?.setAttribute('aria-valuenow', String(now));
    handle.current?.setAttribute('aria-valuetext', inWords(now));
  };
  const place = (now: number) => {
    const { current } = motion;
    const element = box.current;
    // The page was left with a frame still asked for: its scroll jumps as the next one comes,
    // before this picture's listeners are taken off.
    if (!element) {
      current.frame = 0;
      return;
    }
    if (!hold.current?.pulls)
      call(
        inside(byScroll(element, ...(current.page ?? [])) + current.aside, 100),
        true,
      );
    current.behind *= Math.exp(-Math.max(0, now - current.last) / softMs);
    if (Math.abs(current.behind) < 0.02) current.behind = 0;
    current.last = now;
    layers.current ??= splitLayers.map(([part]) =>
      element.querySelector<HTMLElement>(part)!,
    );
    const at = Number((current.to + current.behind).toFixed(3));
    splitLayers.forEach(([, where], index) => {
      layers.current![index]!.style.translate = where(at);
    });
    current.frame = current.behind ? window.requestAnimationFrame(place) : 0;
    if (current.frame || hold.current?.pulls) return;
    tell();
    setValue(told.current);
  };
  const wake = () => {
    const { current } = motion;
    if (current.frame || !box.current) return;
    current.last = performance.now();
    current.frame = window.requestAnimationFrame(place);
  };
  /** From here the edge goes on with the page. */
  const leave = () => {
    motion.current.aside = motion.current.to - byScroll(box.current!);
  };
  const go = (where: number, softly = false) => {
    call(inside(where, 100), softly);
    if (!hold.current?.pulls) leave();
    wake();
    tell();
  };

  const onMove = useEffectEvent((...page: [number, number]) => {
    motion.current.page = page;
    wake();
  });
  useEffect(() => {
    const { current } = motion;
    return () => {
      window.cancelAnimationFrame(current.frame);
      current.frame = 0;
    };
  }, []);
  useEffect(() => {
    if (!near) return;
    const { current } = motion;
    const element = box.current;
    onMove(window.scrollY, window.innerHeight);
    const leave = followScroll((...page) => onMove(...page));
    return () => {
      leave();
      // Off the screen the edge goes back to the page's own; in a tab not looked at, or under
      // „Wylogować się?”, it is only waiting, where the hand left it.
      if (!document.hidden && !element?.closest('[data-covered]'))
        current.aside = 0;
    };
  }, [near]);

  const under = (event: PointerEvent) => {
    const { offset, left, width } = hold.current!;
    return ((event.clientX + offset - left) / width) * 100;
  };
  const pull = (event: PointerEvent) => {
    const { id } = hold.current!;
    hold.current!.pulls = true;
    box.current!.setPointerCapture?.(id);
    box.current!.dataset.held = '';
    box.current!.dataset.byHand = '';
    handle.current?.focus({ preventScroll: true });
    go(under(event), true);
  };
  const letGo = () => {
    const pulled = hold.current?.pulls;
    hold.current = null;
    delete box.current!.dataset.held;
    if (!pulled) return;
    leave();
    setValue(told.current);
  };

  return {
    onPointerDown(event: PointerEvent) {
      const target = event.target as Element;
      if (event.button !== 0 || hold.current || target.closest('a, button'))
        return;
      const knob = target.closest('[data-knob]')?.getBoundingClientRect();
      const { left, width } = box.current!.getBoundingClientRect();
      hold.current = {
        left,
        width,
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        offset: knob ? knob.left + knob.width / 2 - event.clientX : 0,
        pulls: false,
      };
      if (event.pointerType !== 'touch') pull(event);
    },
    onPointerMove(event: PointerEvent) {
      const held = hold.current;
      if (held?.id !== event.pointerId) return;
      if (held.pulls) {
        go(under(event));
        return;
      }
      const across = Math.abs(event.clientX - held.x);
      if (across >= pullPx && across > Math.abs(event.clientY - held.y))
        pull(event);
    },
    onPointerUp(event: PointerEvent) {
      const held = hold.current;
      if (held?.id !== event.pointerId) return;
      // A tap: the edge comes to the place.
      const gone = Math.hypot(event.clientX - held.x, event.clientY - held.y);
      if (!held.pulls && gone < tapPx) go(under(event), true);
      letGo();
    },
    /** The browser has taken the finger to scroll the page. */
    onPointerCancel(event: PointerEvent) {
      if (hold.current?.id === event.pointerId) letGo();
    },
    /** The pointer is gone. (A finger taken over from the part it touched is lost by that part only.) */
    onLostPointerCapture(event: PointerEvent) {
      if (
        event.target === event.currentTarget &&
        hold.current?.id === event.pointerId
      )
        letGo();
    },
    slider: {
      ref: handle,
      'aria-valuenow': value,
      'aria-valuetext': inWords(value),
      onBlur: () => {
        delete box.current!.dataset.byHand;
      },
      onKeyDown(event: KeyboardEvent) {
        const step = {
          ArrowLeft: -4,
          ArrowDown: -4,
          ArrowRight: 4,
          ArrowUp: 4,
          PageDown: -20,
          PageUp: 20,
          Home: -100,
          End: 100,
        }[event.key];
        if (!step) return;
        event.preventDefault();
        delete box.current!.dataset.byHand;
        go(motion.current.to + step, true);
      },
    },
  };
}
