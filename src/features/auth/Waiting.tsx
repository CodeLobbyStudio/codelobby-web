import type { ReactNode } from 'react';
import { RootMark } from '../../app/RootMark';

/** The screen has nothing to ask: something is being done, with a quiet spinner beside it. */
export function Waiting({ children }: { children: ReactNode }) {
  return (
    <p className="auth-waiting" role="status" aria-busy="true">
      <span className="auth-spinner" aria-hidden="true" />
      {children}
    </p>
  );
}

/** The same, while it may still be over at once (useSlow): said only to a screen reader, the window left dark. */
export function QuietWait({ children }: { children: ReactNode }) {
  return (
    <p className="sr-only" role="status" aria-busy="true">
      <RootMark has="quiet-wait" />
      {children}
    </p>
  );
}
