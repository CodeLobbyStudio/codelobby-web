import { useEffect, useEffectEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { useTransitionNavigate } from '../../app/pageTransition';
import { warmLobbies } from '../lobby/lobbyAhead';
import { useSession } from './session';
import { foldSheet, keepPanel, panelStands } from './sheet';
import { forgetSteps } from './steps';

/**
 * Signed in: on to where the person was going, or first to the profile for a name. When the link
 * did its work but the profile has not come (or the session has ended since), on to the sign-in
 * page: it says so, asks again and leads on from there.
 *
 * `leaving`: this screen was being looked at. Its white panel stays until the next page can be shown and folds
 * up over it, as after „Anuluj” (gone in one frame, it left an empty dark window behind); where there is no panel
 * yet, that page comes out of the dark the window is in.
 */
export function SignedIn({
  returnTo,
  leaving = false,
}: {
  returnTo: string;
  leaving?: boolean;
}) {
  const state = useSession();
  const signedIn = state.status === 'authenticated';
  useEffect(() => {
    forgetSteps();
    if (!signedIn) keepPanel();
  }, [signedIn]);
  if (state.status !== 'authenticated')
    return <Navigate to="/login" replace state={{ returnTo }} />;
  const needsProfile =
    state.user.firstName === null || state.user.lastName === null;
  const to = needsProfile ? '/profile' : returnTo;
  const carried = needsProfile ? { returnTo } : undefined;
  return leaving ? (
    <FoldAway to={to} state={carried} user={state.user.id} />
  ) : (
    <Navigate to={to} replace state={carried} />
  );
}

/** The list the next page opens with is waited for so long (ms): the button still says „Logowanie…”. */
const listMs = 500;

function FoldAway({
  to,
  state,
  user,
}: {
  to: string;
  state: { returnTo: string } | undefined;
  user: number;
}) {
  const open = useTransitionNavigate();
  const go = useEffectEvent(async (stopped: () => boolean) => {
    await Promise.all([
      panelStands(),
      to === '/lobbies' &&
        Promise.race([
          warmLobbies(user),
          new Promise((over) => window.setTimeout(over, listMs)),
        ]),
    ]);
    if (!stopped())
      foldSheet(
        () => open(to, { replace: true, state }, 'page-transition-dissolve'),
        { hold: true },
      );
  });
  useEffect(() => {
    let left = false;
    void go(() => left);
    return () => {
      left = true;
    };
  }, []);
  return null;
}
