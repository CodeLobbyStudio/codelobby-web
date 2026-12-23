import { useEffect, useRef } from 'react';
import { makeCloth, type Cloth } from './cloth';
import type { ClothAnswer, ClothNews } from './cloth.worker';
import ClothWorker from './cloth.worker?worker';
import { wantsStill } from './motion';

/**
 * The mist drawn on a thread of its own. A browser that starts here has to wait for the graphics
 * card, over a second the first time: on the page's own thread nothing was painted meanwhile and
 * nothing answered. `cannot` is called where that thread has no WebGL 2 (Safari before 17).
 */
function clothElsewhere(
  canvas: HTMLCanvasElement,
  box: DOMRect,
  drawn: () => void,
  cannot: () => void,
): Cloth {
  const worker = new ClothWorker();
  const tell = (news: ClothNews, moved: Transferable[] = []) =>
    worker.postMessage(news, moved);
  worker.onmessage = ({ data }: MessageEvent<ClothAnswer>) =>
    data === 'drawn' ? drawn() : cannot();
  const there = canvas.transferControlToOffscreen();
  tell(
    {
      canvas: there,
      still: wantsStill(),
      width: box.width,
      height: box.height,
    },
    [there],
  );
  return {
    fit: (x, y) => tell({ call: 'fit', x, y }),
    move: (x, y) => tell({ call: 'move', x, y }),
    leave: () => tell({ call: 'leave' }),
    show: (shown) => tell({ call: 'show', shown }),
    stop: () => worker.terminate(),
  };
}

/**
 * The mist once made, kept for as long as the site is open: making it takes the graphics card some 50 ms, and at each
 * coming back to the home page that was felt. Away from it the mist stands still and is drawn nowhere;
 * come back to, it goes on from its last picture.
 */
let kept:
  | {
      canvas: HTMLCanvasElement;
      cloth?: Cloth;
      drawn: boolean;
      /** The page it is on hears that its first picture is there. */
      say?: () => void;
    }
  | undefined;

/**
 * The background of the opening: mist that drifts slowly all the time and lights up where the
 * pointer goes (cloth.ts). It fills the first screen from edge to edge, under the header too. Drawn only while
 * it is on screen, and not while the page's one pause (under the films) has `stopped` it: then it
 * stands as it was. It does not move while the page still `waits` with what is heavy. With reduced
 * motion one still picture; without WebGL the CSS gradient under it stays.
 */
export function LivingBackground({
  stopped = false,
  waits = false,
}: {
  stopped?: boolean;
  waits?: boolean;
}) {
  const waiting = useRef(waits);
  useEffect(() => {
    waiting.current = waits;
  }, [waits]);
  const place = useRef<HTMLDivElement>(null);
  /** Whether it is stopped now, and how the mist hears of it. */
  const stop = useRef(stopped);
  const tell = useRef<() => void>(undefined);
  useEffect(() => {
    const element = place.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    let cloth: Cloth | undefined;
    let shown = true;
    const show = () => cloth?.show(shown && !stop.current && !waiting.current);
    tell.current = show;
    const say = () => {
      element.dataset.drawn = '';
    };
    // A canvas once handed to another thread cannot be taken back, so each start has a new one.
    const canvas = () => {
      const made = document.createElement('canvas');
      element.replaceChildren(made);
      kept = { canvas: made, drawn: false, say };
      return made;
    };
    const drawn = () => {
      if (!kept) return;
      kept.drawn = true;
      kept.say?.();
    };
    const here = () => {
      cloth?.stop();
      cloth = makeCloth(canvas(), wantsStill(), drawn);
      kept!.cloth = cloth;
      const { width, height } = element.getBoundingClientRect();
      cloth?.fit(width, height);
      show();
    };
    let box = element.getBoundingClientRect();
    // After the page's first picture: asked for sooner, the graphics card would make that one wait.
    // Nor while one page turns into another: starting it holds the graphics card, and the change stood
    // still half way. Until then the same colours in the page's own background stand for it.
    let timer = 0;
    let frame = 0;
    if (kept?.cloth) {
      element.replaceChildren(kept.canvas);
      cloth = kept.cloth;
      kept.say = say;
      if (kept.drawn) say();
      cloth.fit(box.width, box.height);
    }
    frame = window.requestAnimationFrame(function start() {
      if (
        waiting.current ||
        document.documentElement.classList.contains('page-transition')
      ) {
        frame = window.requestAnimationFrame(start);
        return;
      }
      timer = window.setTimeout(() => {
        if (cloth) {
          show();
          return;
        }
        if (
          typeof Worker !== 'undefined' &&
          'transferControlToOffscreen' in HTMLCanvasElement.prototype
        ) {
          cloth = clothElsewhere(canvas(), box, drawn, here);
          kept!.cloth = cloth;
        } else here();
        show();
      });
    });

    const move = (event: PointerEvent) => {
      if (!shown || stop.current) return;
      const { left, top, width, height } = element.getBoundingClientRect();
      if (!width || !height) return;
      cloth?.move(
        (event.clientX - left) / width,
        1 - (event.clientY - top) / height,
      );
    };
    const leave = () => cloth?.leave();
    // A finger comes down anywhere: its way does not go on from where the last one was lifted.
    const down = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') leave();
    };
    const resize = new ResizeObserver(() => {
      const now = element.getBoundingClientRect();
      if (now.width === box.width && now.height === box.height) return;
      box = now;
      cloth?.fit(now.width, now.height);
    });
    resize.observe(element);
    const sight = new IntersectionObserver((entries) => {
      shown = entries.at(-1)?.isIntersecting ?? false;
      show();
    });
    sight.observe(element);
    if (!wantsStill()) {
      // The whole window's: the header lies over the mist, and it parts there too.
      window.addEventListener('pointermove', move, { passive: true });
      window.addEventListener('pointerdown', down, { passive: true });
      document.documentElement.addEventListener('pointerleave', leave);
    }
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      cloth?.show(false);
      cloth?.leave();
      if (kept?.say === say) kept.say = undefined;
      resize.disconnect();
      sight.disconnect();
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      document.documentElement.removeEventListener('pointerleave', leave);
      delete element.dataset.drawn;
      element.replaceChildren();
    };
  }, []);
  useEffect(() => {
    stop.current = stopped;
    tell.current?.();
  }, [stopped]);
  return <div ref={place} className="home-cloth" aria-hidden="true" />;
}
