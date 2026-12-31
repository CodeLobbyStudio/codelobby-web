import { useState } from 'react';
import type { ReactNode } from 'react';
import { SwapText } from '../../shared/components/SwapText';
import { canAnimate } from '../../app/pageTransition';

/**
 * The frame every white-panel screen shares (logowanie, hasło, kod, links from e-mails, the
 * profile's operations): the title stays where it is; between screens only the content and the
 * links under it change (styles.css: the content's height and the links' place glide, the words
 * fade). The way home stands in the page's corner (SiteShell).
 */
export function AuthFrame({
  title,
  mark,
  nav,
  step,
  settled = false,
  children,
}: {
  title: string;
  /** Over the title: the person's circle, where one is signed in. */
  mark?: ReactNode;
  /** The words at the foot (the terms, "Nie masz jeszcze konta?", "Wróć do logowania"). */
  nav?: ReactNode;
  /**
   * The step inside one screen (the form, then "Sprawdź skrzynkę"): when it changes, the content
   * fades in (the background and the links' frame stay).
   */
  step?: string;
  /** The panel is there already (from another sign-in screen): no entrance of its own. */
  settled?: boolean;
  children: ReactNode;
}) {
  // Only a change of step fades in; the screen's first content comes with the page. Where the
  // change runs as a View Transition (transitionStep), that already fades it: not twice.
  const [shownStep, setShownStep] = useState(step);
  const [stepChanged, setStepChanged] = useState(false);
  if (step !== shownStep) {
    setShownStep(step);
    setStepChanged(true);
  }
  return (
    <section className="auth-layout content-width" aria-labelledby="auth-title">
      <div
        className={settled ? 'auth-panel auth-panel--settled' : 'auth-panel'}
      >
        <div className="auth-heading">
          {mark}
          <h1 id="auth-title">
            <SwapText swapKey={title}>{title}</SwapText>
          </h1>
        </div>
        <div
          key={step}
          data-stepped={stepChanged || undefined}
          className={
            stepChanged && !canAnimate()
              ? 'auth-body auth-body--step'
              : 'auth-body'
          }
        >
          {children}
        </div>
        {nav && <div className="auth-nav">{nav}</div>}
      </div>
    </section>
  );
}
