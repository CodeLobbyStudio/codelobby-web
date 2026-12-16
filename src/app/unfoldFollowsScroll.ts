/**
 * The entrances in which a white panel unfolds from its top down to where the window's bottom edge
 * is when the page opens at its top: the profile's and the lobby section's (profile.css), a
 * document's (legal.css), Zespół's and Kontakt's (showcase.css, the frame and the panel in it).
 */
const unfolds = new Set([
  'profile-unfold',
  'legal-unfold',
  'showcase-reveal',
  'showcase-reveal-panel',
]);

/**
 * The page can be scrolled while such a panel unfolds. The unfold then reaches as much further
 * (--unfold-scrolled, which the keyframes add to their last step): otherwise the part of the panel
 * that has come onto the screen stayed cut off until the motion ended, and jumped in there. Only
 * the panel that unfolds is restyled, and only while it does. Gives back what stops the listening.
 */
export function unfoldFollowsScroll() {
  if (typeof document === 'undefined') return () => {};
  const onStart = (event: AnimationEvent) => {
    const { target } = event;
    if (!unfolds.has(event.animationName) || !(target instanceof HTMLElement))
      return;
    const panel = target;
    const unfold = panel
      .getAnimations?.()
      .find(
        (animation) =>
          animation instanceof CSSAnimation &&
          animation.animationName === event.animationName,
      );
    if (!unfold) return;
    let followed = false;
    const stop = () => {
      window.removeEventListener('scroll', follow);
      if (followed) panel.style.removeProperty('--unfold-scrolled');
    };
    function follow() {
      // Taken off the page meanwhile (another page was gone to).
      if (!panel.isConnected) {
        stop();
        return;
      }
      const scrolled = Math.max(0, Math.round(window.scrollY));
      if (!scrolled && !followed) return;
      followed = true;
      panel.style.setProperty('--unfold-scrolled', `${scrolled}px`);
    }
    follow();
    window.addEventListener('scroll', follow, { passive: true });
    // Ended, or cut short (the page left, the motion taken off): either way there is nothing left
    // to reach for.
    unfold.finished.then(stop, stop);
  };
  document.addEventListener('animationstart', onStart);
  return () => document.removeEventListener('animationstart', onStart);
}
