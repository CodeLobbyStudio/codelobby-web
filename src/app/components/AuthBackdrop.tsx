import { useEffect, useRef } from 'react';
import { whenSettled } from '../../features/workspace/whenIdle';
import type { BackdropNews } from './authBackdrop.worker';
import BackdropWorker from './authBackdrop.worker?worker';
import { lightPainter } from './authLight';

/*
 * The soft light behind the sign-in screens. As a CSS gradient it spans only 6 of the 256 levels
 * (from the page's #08090a to about #0e0f10), so the browser draws ~6 flat bands, each 85–90 px
 * wide, with visible edges: worst on OLED and on large screens. Here every pixel gets its exact
 * value (OKLab, a Gaussian fall-off) plus noise smaller than one level before it is rounded: the
 * bands are gone and no grain shows. It is drawn once per size, then it is a still picture.
 *
 * The same light, without the noise, is the background of the screen (auth-light.png in styles.css,
 * --auth-glow-*): it shows until the picture is drawn, and wherever a canvas cannot be. So the
 * picture can wait until the page has come in: the graphics card needs some 0.1 s to set a canvas
 * up, and the panel just moving in would stop for it.
 */

type Job = { cancel(): void };

/**
 * On the page's own thread (a browser that cannot hand a canvas to another one): in slices of about
 * 8 ms, shown all at once at the end; until then the canvas keeps its previous picture.
 */
function paintHere(canvas: HTMLCanvasElement, width: number, height: number) {
  let timer: number | undefined;
  const job: Job = { cancel: () => window.clearTimeout(timer) };
  const context = canvas.getContext('2d', { alpha: false });
  if (!context || !width || !height) return job;
  const light = lightPainter(width, height, window.innerWidth);
  const slice = () => {
    const until = performance.now() + 8;
    if (!light.more(() => performance.now() >= until)) {
      timer = window.setTimeout(slice, 0);
      return;
    }
    canvas.width = width;
    canvas.height = height;
    context.putImageData(new ImageData(light.data, width, height), 0, 0);
  };
  slice();
  return job;
}

/** One thread for every such canvas, made when the first picture is due. */
let elsewhere: Worker | undefined;
let lastId = 0;
/** The canvases handed over: a canvas can be handed over only once. */
const handed = new WeakMap<HTMLCanvasElement, number>();

/**
 * How this canvas gets its picture. On another thread where the browser can: putting a whole
 * window's picture into a canvas held the page for 0.2 to 0.35 s in a fresh browser, a second or two
 * after the sign-in screen opened, just as one begins to type.
 */
function painterOf(canvas: HTMLCanvasElement) {
  if (
    typeof Worker === 'undefined' ||
    typeof canvas.transferControlToOffscreen !== 'function'
  )
    return {
      paint: (width: number, height: number) =>
        paintHere(canvas, width, height),
      leave() {},
    };
  const tell = (news: BackdropNews, moved: Transferable[] = []) => {
    elsewhere ??= new BackdropWorker();
    elsewhere.postMessage(news, moved);
  };
  const idOf = () => {
    const known = handed.get(canvas);
    if (known !== undefined) return known;
    const id = ++lastId;
    const there = canvas.transferControlToOffscreen();
    handed.set(canvas, id);
    tell({ id, canvas: there }, [there]);
    return id;
  };
  return {
    paint(width: number, height: number): Job {
      if (width && height)
        tell({ id: idOf(), width, height, viewportWidth: window.innerWidth });
      return { cancel() {} };
    },
    // Once the canvas is gone for good (not only looked away from for a moment, as React does
    // while developing), the other thread lets its picture go too.
    leave() {
      const id = handed.get(canvas);
      if (id === undefined) return;
      window.setTimeout(() => {
        if (!canvas.isConnected) tell({ id, drop: true });
      }, 0);
    },
  };
}

export function AuthBackdrop() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const painter = painterOf(element);
    let timer: number | undefined;
    let job: Job | undefined;
    let dropFirst = () => {};
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.round(entry.contentRect.width);
      const height = Math.round(entry.contentRect.height);
      const draw = () => {
        job?.cancel();
        job = painter.paint(width, height);
      };
      window.clearTimeout(timer);
      // The first picture once the page is at rest; the next when a window stops being resized.
      dropFirst();
      if (!job) dropFirst = whenSettled(draw);
      else timer = window.setTimeout(draw, 150);
    });
    observer.observe(element);
    return () => {
      window.clearTimeout(timer);
      dropFirst();
      job?.cancel();
      observer.disconnect();
      painter.leave();
    };
  }, []);
  return <canvas ref={canvas} className="auth-backdrop" aria-hidden="true" />;
}
