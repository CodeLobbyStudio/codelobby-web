import { useState, type ReactNode } from 'react';
import { useSession } from './session';
import { SessionRecovery } from './SessionRecovery';
import { SessionPending } from './SessionPending';
import { SignedIn } from './SignedIn';

/**
 * A sign-in screen is for someone not signed in: a session that is there leads on, one that cannot
 * be checked asks to try again, and while a saved one is being restored the screen stays quiet
 * (`busy`: it is this screen's own signing in). Signed in on this very screen, it stays until the next page
 * takes its place (SignedIn: `leaving`).
 */
export function SignInGate({
  returnTo,
  busy,
  children,
}: {
  returnTo: string;
  busy: boolean;
  children: ReactNode;
}) {
  const { status } = useSession();
  const signedIn = status === 'authenticated';
  const [shown, setShown] = useState(false);
  if (status === 'unavailable') return <SessionRecovery />;
  if (status === 'initializing' && !busy)
    return <SessionPending layout="auth" />;
  if (signedIn && !shown) return <SignedIn returnTo={returnTo} />;
  if (!shown) setShown(true);
  return (
    <>
      {signedIn && <SignedIn returnTo={returnTo} leaving />}
      {children}
    </>
  );
}
