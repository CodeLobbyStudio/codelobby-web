/*
 * The motion of another subject (another submitted solution) in the same workspace
 * (SubjectSwap): short, because the host steps through many of them. The old content has left
 * before the new one comes, so two texts never lie on each other.
 */

/** Old content as it looked: its text, its place and a copy styled like it. */
export type Shot = { text: string; rect: DOMRect; look: HTMLElement };

export const swapTiming: KeyframeAnimationOptions = { duration: 300 };

/** The moment the old content is gone and the new one starts to show. */
const turn = 0.34;

export const goOut: Keyframe[] = [
  { opacity: 1, easing: 'cubic-bezier(0.4, 0, 1, 1)' },
  { opacity: 0, offset: turn },
  { opacity: 0 },
];

export const comeIn: Keyframe[] = [
  { opacity: 0 },
  { opacity: 0, offset: turn, easing: 'cubic-bezier(0, 0, 0.2, 1)' },
  { opacity: 1 },
];

/** Comes in with nothing to wait for. */
export const appear: Keyframe[] = [{ opacity: 0 }, { opacity: 1 }];

/** A badge has its new width when the new words show, and keeps the old one while they leave. */
export function resize(from: number, to: number): Keyframe[] {
  const easing = 'cubic-bezier(0.2, 0, 0, 1)';
  const [before, after] = [{ width: `${from}px` }, { width: `${to}px` }];
  return to > from
    ? [{ ...before, easing }, { ...after, offset: turn }, after]
    : [before, { ...before, offset: turn, easing }, after];
}

// What makes a word or a badge look as it does, kept on its copy.
const looks = [
  'box-sizing',
  'display',
  'align-items',
  'justify-content',
  'gap',
  'width',
  'height',
  'padding',
  'border',
  'border-radius',
  'background-color',
  'background-image',
  'box-shadow',
  'color',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'font-stretch',
  'font-variant-numeric',
  'font-feature-settings',
  'font-variation-settings',
  'letter-spacing',
  'line-height',
  'text-transform',
  'white-space',
  'overflow',
  'text-overflow',
  'overflow-wrap',
  'vertical-align',
  'flex-shrink',
  'fill',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
];

export function shoot(element: HTMLElement): Shot {
  const look = element.cloneNode(true) as HTMLElement;
  const from = [element, ...element.querySelectorAll('*')];
  const to = [look, ...look.querySelectorAll('*')];
  from.forEach((node, index) => {
    const style = getComputedStyle(node);
    const target = (to[index] as HTMLElement | SVGElement).style;
    for (const name of looks)
      target.setProperty(name, style.getPropertyValue(name));
  });
  look.removeAttribute('data-swap');
  look.setAttribute('aria-hidden', 'true');
  return {
    text: element.textContent ?? '',
    rect: element.getBoundingClientRect(),
    look,
  };
}

/** Puts the old content back over the page, where it was, to dissolve out. */
export function placeGhost({ rect, look }: Shot) {
  const style = look.style;
  if (style.getPropertyValue('display') === 'inline') {
    style.setProperty('display', 'block');
    style.setProperty('line-height', `${rect.height}px`);
    style.setProperty('white-space', 'pre');
  }
  const place = {
    position: 'fixed',
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    margin: '0',
    'pointer-events': 'none',
    'z-index': '20',
  };
  for (const [name, value] of Object.entries(place))
    style.setProperty(name, value);
  document.body.append(look);
  return look;
}
