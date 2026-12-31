import { useLayoutEffect } from 'react';

/** The page change between „Moje zadania” and a task's wizard (useTransitionNavigate). */
export const taskMorph = 'page-transition-task';

/** The page change between „Moje lobby” and a lobby itself (useTransitionNavigate). */
export const roomMorph = 'page-transition-room';

/** The page change between a row of a lobby's results and that solution (useTransitionNavigate). */
export const reviewMorph = 'page-transition-review';

/** The page change from the top of the home page to the lobby section (useTransitionNavigate). */
export const unfoldFade = 'page-transition-unfold';

/**
 * How much livelier the section comes in then: all of its entrance, in the same proportions, once
 * the light page has mostly gone out (ms), so the two titles are not seen through each other.
 */
const unfoldPace = 1.35;
const unfoldAfter = 90;
/** All of it, and a little more. */
const unfoldMs = 1000;

/** The page change from the end of the home page to the lobby section (useTransitionNavigate). */
export const waysMorph = 'page-transition-ways';

/** The same for a person who has to sign in first: that screen has no panel to open into. */
export const duskFade = 'page-transition-dusk';

/**
 * The entrances of the profile (profile.css) and of the lobby section (lobby-showcase.css): the
 * person or the badge, the title, the switch, the panel unfolding, the footer; of a room's parts;
 * and of a solution (submission-review.css).
 */
const entrance = new Set([
  'profile-rise',
  'profile-unfold',
  'profile-fade',
  'lobby-footer-in',
  'room-part-in',
  'review-rise',
]);

const quickened = new WeakSet<Animation>();

function quicken(animation: Animation) {
  // `stage` may bring the same ones again.
  if (quickened.has(animation)) return;
  quickened.add(animation);
  const delay = Number(animation.effect?.getTiming().delay ?? 0);
  animation.effect?.updateTiming({ delay: delay + unfoldAfter });
  animation.updatePlaybackRate(unfoldPace);
}

/**
 * The faint blur of the pages (styles.css) comes only once everything stands: the graphics card gets
 * it ready the first time for some 0.1–0.2 s, and the unfolding panel stopped for as long.
 */
function sharpMeanwhile() {
  document
    .querySelector('.site-shell--account > main')
    ?.animate({ filter: ['none', 'none'] }, unfoldMs);
}

/**
 * Coming from a list to one of its items and back („Moje zadania” and a task's wizard, „Moje
 * lobby” and a lobby), the white panel turns into the other page's, and a row opens into its lobby
 * or its solution: that is the way in, so the page's own entrance is not played over it. From the top
 * of the home page the entrance itself is the way in, at its own pace (unfoldPace). `stage` changes
 * when more of the page comes while the way in may still be starting.
 */
export function useMorphEntrance(stage?: unknown) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const unfolds = root.classList.contains(unfoldFade);
    if (
      !(
        unfolds ||
        [taskMorph, roomMorph, reviewMorph, waysMorph].some((morph) =>
          root.classList.contains(morph),
        )
      ) ||
      typeof document.body.getAnimations !== 'function' ||
      typeof CSSAnimation === 'undefined'
    )
      return;
    if (unfolds) sharpMeanwhile();
    // The page's, not the document's: that question can crash the page in Safari (pageTransition: picturesCrash).
    for (const animation of document.body.getAnimations({ subtree: true }))
      if (
        animation instanceof CSSAnimation &&
        entrance.has(animation.animationName)
      )
        if (unfolds) quicken(animation);
        else animation.finish();
  }, [stage]);
}
