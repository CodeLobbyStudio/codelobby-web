/**
 * The wizard's references and the explanation under a ranking open and close as quickly as the
 * lists elsewhere, but start gently: a tall part comes and goes, and a sharp start reads as a jump.
 */
export const flowOpen: KeyframeAnimationOptions = {
  duration: 400,
  easing: 'cubic-bezier(0.3, 0, 0.15, 1)',
};
export const flowClose: KeyframeAnimationOptions = {
  duration: 320,
  easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
};

/**
 * How far the page is to be scrolled for an opened card to be seen whole: below the sticky page
 * header and above the bottom of the window. A card taller than the window is shown from its top.
 */
export function revealDistance(card: HTMLElement) {
  const header = document.querySelector<HTMLElement>('.site-header');
  const sticky =
    header && ['sticky', 'fixed'].includes(getComputedStyle(header).position);
  const top =
    (sticky ? Math.max(0, header.getBoundingClientRect().bottom) : 0) + 12;
  const bottom = window.innerHeight - 16;
  // Where the card ends up, not where its slide starts: layout offsets ignore transforms.
  let pageTop = 0;
  for (let element: HTMLElement | null = card; element;) {
    pageTop += element.offsetTop;
    element = element.offsetParent as HTMLElement | null;
  }
  const boxTop = pageTop - window.scrollY;
  const boxBottom = boxTop + card.offsetHeight;
  return card.offsetHeight > bottom - top || boxTop < top
    ? boxTop - top
    : Math.max(0, boxBottom - bottom);
}
