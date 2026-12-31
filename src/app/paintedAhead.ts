import { whenSettled } from '../features/workspace/whenIdle';

/*
 * Small samples of all the site draws: a gradient in a rounded box, a soft shadow, a masked word, a layer
 * with round corners going out. The first time a browser draws a new kind of thing, the graphics card makes a
 * little program for it, 20 to 230 ms each, and the whole screen waits. In a fresh browser that fell on the
 * first clicks: opening a lobby stood still for half a second, on a fast computer too. Here each kind is drawn
 * once ahead, 9 px big and all but clear, while the person is still and nothing moves. The browser then keeps
 * the programs, for later visits too.
 *
 * What a click still has to make is seen in a trace (chrome://tracing, "skia" and "gpu.dawn":
 * CreatePipelineAsyncEvent): a new look with a big one there needs its sample here.
 */
const at = (place: number, look: string, inside = '') =>
  `<i style="position:absolute;top:1px;left:${1 + place * 12}px;width:9px;height:9px;${look}">${inside}</i>`;
const layer = (look: string) =>
  `<i style="position:absolute;inset:0;will-change:transform;${look}"></i>`;
const twoLayers =
  layer('background:#456') + layer('inset:3px;background:#567;opacity:.5');
const photo =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAGklEQVR4nGOwiar4H2VT8Z+hIsrmv01F1AkARZUH/inFudEAAAAASUVORK5CYII=';
const word = 'font:700 9px sans-serif;color:#456;';
const mixed =
  'linear-gradient(color-mix(in srgb,#a33 60%,#fff),color-mix(in srgb,#3a3 60%,#000))';

/**
 * White panels as they unfold (the profile, the lobby section) and turn into one another (a task's wizard). For
 * a box of a few pixels the card has other programs: these are the smallest that make the panels' own, 20 to
 * 110 ms each, in the middle of their opening.
 */
const inPanel = (look: string) =>
  `<i style="position:absolute;inset:0 0 -9px 0;will-change:opacity;opacity:.6;${look}"><b style="position:absolute;left:4px;top:4px;font:14px sans-serif;color:#789;will-change:transform">ab</b><b style="position:absolute;left:4px;bottom:4px;width:20px;height:9px;background:#567;will-change:transform"></b></i>`;
const card =
  'position:absolute;left:8px;top:8px;width:128px;height:96px;background:#345;';
const panels = [
  // Words coming and going within round corners.
  {
    size: 'width:150px;height:112px',
    look: `<i style="${card}border-radius:8px;overflow:hidden"><b style="position:absolute;inset:0;background:#456;font:14px sans-serif;color:#789;will-change:opacity;opacity:.6">ab</b></i>`,
  },
  // Content past the panel's round end; the same with the panel on a part of a pixel.
  {
    size: 'width:150px;height:112px',
    look: `<i style="${card}clip-path:inset(0 round 8px);will-change:clip-path">${inPanel('')}</i>`,
  },
  {
    size: 'width:150px;height:112px',
    look: `<i style="${card}clip-path:inset(0 round 8px);transform:translateY(.4px);will-change:clip-path,transform">${inPanel('')}</i>`,
  },
  // A panel whose fading in has just ended, still opening (signing in, 75–100 ms).
  {
    size: 'width:150px;height:112px',
    look: `<style>@keyframes seen{from{opacity:1}to{opacity:1}}</style><i style="${card}clip-path:inset(0 round 8px);animation:seen .2s linear infinite"><b style="position:absolute;left:4px;top:4px;font:14px sans-serif;color:#789;will-change:transform">ab</b><b style="position:absolute;left:4px;bottom:4px;width:20px;height:9px;background:#567;will-change:transform"></b></i>`,
  },
  // The panel itself coming in, not yet at its full height.
  {
    size: 'width:260px;height:200px',
    look: `<i style="position:absolute;left:20px;top:20px;width:200px;height:160px;background:#345;clip-path:inset(0 0 40px 0 round 20px);will-change:clip-path,transform,opacity;opacity:.6"><i style="position:absolute;left:9px;top:9px;width:50px;height:30px;background:#456;will-change:transform"></i></i>`,
  },
];

/**
 * What the first clicks need: another page, signing in, the home page. Drawn one group at a time, in between the
 * page can answer; each group once for the whole visit, taken off its list.
 */
const groups: (string | (typeof panels)[number])[] = [
  // Seen at the first click of most people.
  ...panels,
  // Shadows, thin rings, drawn lines.
  at(
    0,
    'border-radius:3px;background:#345;box-shadow:0 1px 3px #0008,0 0 0 1px #0004',
  ) +
    at(
      1,
      'clip-path:inset(-4px round 6px);border-radius:3px;background:#345;box-shadow:0 2px 5px #000a,0 6px 16px #0006',
    ) +
    at(2, 'border:1px solid #456;border-radius:4px;opacity:.5') +
    at(
      3,
      '',
      '<svg width="9" height="9" viewBox="0 0 9 9" fill="none" stroke="#456"><circle cx="4.5" cy="4.5" r="3" stroke-width="1.5" stroke-dasharray="7 20" stroke-linecap="round"/><path d="M1 1L4 6L8 2"/></svg>',
    ) +
    at(
      4,
      '',
      `<svg width="30" height="9" viewBox="0 0 30 9"><path d="M1 1C9 -3 3 12 12 4S20 9 28 2Q14 14 1 1ZM4 2C8 9 14 -4 20 6Z" fill="#456" fill-rule="evenodd"/></svg><b style="position:absolute;inset:0;${word}mask-image:linear-gradient(90deg,#000,#0000)">ab</b>`,
    ),
  // Masks, words with a shadow, a photo with round corners.
  at(0, `${word}mask-image:linear-gradient(90deg,#000,#0000)`, 'a') +
    at(1, 'background:#345;mask-image:linear-gradient(90deg,#000,#0000)') +
    at(
      2,
      'mask-image:linear-gradient(90deg,#000,#0000);will-change:transform',
      layer('background:#567'),
    ) +
    at(3, 'background:#345;filter:drop-shadow(0 1px 2px #000)') +
    at(4, `${word}text-shadow:0 1px 6px #000`, 'ab') +
    at(5, `border-radius:3px;background:center/cover url(${photo})`),
  // Layers with round corners, coming and going as one page changes into another.
  at(
    0,
    'border-radius:4px;overflow:hidden;will-change:transform;opacity:.6',
    layer('background:#345'),
  ) +
    at(
      1,
      'clip-path:inset(0 round 4px);will-change:transform,opacity;opacity:.6',
      twoLayers,
    ) +
    at(
      2,
      'clip-path:inset(0 round 4px);will-change:transform,opacity',
      twoLayers,
    ) +
    at(3, 'border-radius:4px;overflow:hidden;will-change:transform', twoLayers),
  // The faint blur of the pages (styles.css), and the glass of the header.
  at(0, 'filter:blur(.28px);will-change:transform,filter', twoLayers) +
    at(1, 'background:#345;filter:blur(.28px)'),
  at(0, 'background:#3458;backdrop-filter:blur(4px)') +
    at(1, 'background:#3458;backdrop-filter:blur(16px) saturate(1.4)'),
];

/** What the home page's lower parts need, and a lobby's ranking later on: first there, last anywhere else. */
const gradients: typeof groups = [
  // Gradients: bars of a ranking, panels, the light of the home page.
  at(0, 'border-radius:3px;background:linear-gradient(#123,#345)') +
    at(1, 'border-radius:3px;background:linear-gradient(90deg,#1238,#3450)') +
    at(2, 'background:linear-gradient(#123,#345)') +
    at(3, 'background:linear-gradient(90deg,#1238,#3450)') +
    at(4, 'background:radial-gradient(circle,#1238,#3450)'),
  at(0, `border-radius:3px;background:${mixed}`) +
    at(1, `background:${mixed}`) +
    at(
      2,
      'clip-path:inset(1px round 3px);background:linear-gradient(#123,#345)',
    ),
];

/**
 * The shadow under a card lifted from a list as its lobby or solution opens: with nothing of its own behind the
 * shadow, and no smaller than this, it is drawn another way (35 ms). Not on the home page, from where no such list
 * opens: there it fell on the first scrolling.
 */
const lifted: typeof groups = [
  {
    size: 'width:520px;height:400px',
    look: `<i style="position:absolute;left:100px;top:90px;width:320px;height:200px;border-radius:20px;overflow:clip;box-shadow:0 1rem 3rem rgb(9 9 11/24%);will-change:transform"></i>`,
  },
];

/** How long one group stays: long enough to be painted and shown. */
const shownMs = 140;

/**
 * Draws the samples in the page's free moments, the first after `delay` ms. Gives back what stops it; asked
 * again, it goes on from where it was. The gradients first: 90 to 150 ms each, they held the first click on a lobby
 * that is over, and they are met by scrolling down the home page (`home`).
 */
export function paintedAhead(delay: number, home: boolean) {
  const lists = home ? [gradients, groups] : [gradients, lifted, groups];
  const next = () => lists.find((list) => list.length);
  if (!next() || typeof window.requestIdleCallback !== 'function')
    return undefined;
  let box: HTMLElement | undefined;
  let timer = 0;
  let cancel = whenSettled(draw, delay);
  function draw() {
    const group = next()?.shift();
    if (!group) return;
    box = document.createElement('div');
    box.setAttribute('aria-hidden', 'true');
    const { size, look } =
      typeof group === 'string'
        ? { size: 'width:7rem;height:11px', look: group }
        : group;
    // Not quite clear: what cannot be seen at all is not drawn.
    box.style.cssText = `position:fixed;left:0;bottom:0;${size};contain:strict;pointer-events:none;will-change:opacity;opacity:0.004`;
    box.innerHTML = look;
    document.body.append(box);
    timer = window.setTimeout(() => {
      box?.remove();
      if (next()) cancel = whenSettled(draw, 0);
    }, shownMs);
  }
  return () => {
    cancel();
    window.clearTimeout(timer);
    box?.remove();
  };
}
