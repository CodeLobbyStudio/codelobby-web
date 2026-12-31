/*
 * The white panel of a sign-in screen (sheet.css) being left: it folds up over the page that already comes out
 * of the dark under it (pageTransition: throughDark). Its screen goes at once, so what folds is a likeness of
 * it, laid where it was above everything. It begins with the next frame, whatever the page is busy with.
 */

const foldMs = 280;

/** What the panel stands in, as names only: what is said of it in the styles is found by them. */
function around(panel: HTMLElement, likeness: HTMLElement) {
  let inner = likeness;
  for (
    let above = panel.parentElement;
    above && above !== document.body && above.id !== 'root';
    above = above.parentElement
  ) {
    const frame = document.createElement(above.tagName);
    frame.className = above.className;
    for (const name of ['data-late', 'data-stepped'])
      if (above.hasAttribute(name))
        frame.setAttribute(name, above.getAttribute(name)!);
    // No box of its own.
    frame.style.setProperty('display', 'contents', 'important');
    frame.append(inner);
    inner = frame;
  }
  return inner;
}

/** Its parts stand (they came in long ago); what still goes round (the button's spinner) goes on from there. */
function goOnFrom(panel: HTMLElement, likeness: HTMLElement) {
  const own = [panel, ...panel.querySelectorAll('*')];
  const theirs = [likeness, ...likeness.querySelectorAll('*')];
  const running = new Map<string, Animation>();
  const nameOf = (animation: Animation, parts: Element[]) => {
    const { target, pseudoElement } = animation.effect as KeyframeEffect;
    return `${parts.indexOf(target!)} ${pseudoElement} ${(animation as CSSAnimation).animationName}`;
  };
  for (const animation of panel.getAnimations({ subtree: true }))
    if (animation instanceof CSSAnimation)
      running.set(nameOf(animation, own), animation);
  for (const animation of likeness.getAnimations({ subtree: true })) {
    if (!(animation instanceof CSSAnimation)) continue;
    const same = running.get(nameOf(animation, theirs));
    if (same) animation.currentTime = same.currentTime;
    else animation.finish();
  }
}

/**
 * Lifts the panel on screen over everything and folds it up; nothing where there is none. With `hold` it stands
 * there until what is given back is called.
 */
export function foldLifted(hold = false) {
  const panel = document.querySelector<HTMLElement>(
    '.account-sheet .auth-panel',
  );
  if (!panel) return undefined;
  const { left, top, width, height } = panel.getBoundingClientRect();
  const likeness = panel.cloneNode(true) as HTMLElement;
  // Nobody's second field: a new page looks for the one to begin in (RouteEffects).
  for (const part of [
    likeness,
    ...likeness.querySelectorAll('[id], [name], [data-first-field]'),
  ])
    for (const name of ['id', 'name', 'data-first-field'])
      part.removeAttribute(name);
  // What was typed is not in the markup. A password's dots look the same over any letters.
  const fields = likeness.querySelectorAll('input');
  panel.querySelectorAll('input').forEach((field, index) => {
    fields[index]!.value =
      field.type === 'password' ? 'x'.repeat(field.value.length) : field.value;
  });
  likeness.style.cssText += `;position:fixed;inset:auto;left:${left}px;top:${top}px;width:${width}px;height:${height}px;margin:0;box-sizing:border-box`;
  const lifted = document.createElement('div');
  lifted.className = 'page-lifted';
  lifted.setAttribute('aria-hidden', 'true');
  lifted.setAttribute('inert', '');
  lifted.append(around(panel, likeness));
  document.body.append(lifted);
  goOnFrom(panel, likeness);
  // Left while it was still unfolding: it folds back from there.
  const { clipPath } = getComputedStyle(panel);
  panel.style.visibility = 'hidden';
  let folding = false;
  const fold = () => {
    if (folding) return;
    folding = true;
    // As in sheet.css (sheet-fold). The fading by itself: that part the graphics card can do alone.
    const timing = {
      duration: foldMs,
      easing: 'cubic-bezier(0.4, 0, 0.8, 0.5)',
      fill: 'both',
    } as const;
    likeness.animate(
      [
        {
          clipPath: clipPath.startsWith('inset(')
            ? clipPath
            : 'inset(0 round 1.25rem)',
        },
        { clipPath: 'inset(0 0 calc(100% - 2.5rem) 0 round 1.25rem)' },
      ],
      timing,
    );
    likeness.animate(
      [{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }],
      timing,
    );
    window.setTimeout(() => lifted.remove(), foldMs + 40);
  };
  // Not quite solid while it stands: what it takes to draw it fading is made now and not in the middle of that.
  if (hold) likeness.style.opacity = '0.999';
  else fold();
  return fold;
}
