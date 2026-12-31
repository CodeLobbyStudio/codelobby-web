import { useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { authApi } from './api/authApi';
import { session, useSession } from './session';
import { accountReturnPath } from './returnPath';
import { SignInFrame } from './SignInFrame';
import { SignedIn } from './SignedIn';
import { QuietWait, Waiting } from './Waiting';
import { useSlow } from './useSlow';
import { isSignInProvider, providerNames } from './providerSignIn';

/**
 * One exchange per code: the code works once, and in development React runs the effect twice.
 * The promise ends with the session signed in.
 */
const exchanges = new Map<string, Promise<void>>();

function exchange(provider: string, code: string) {
  let pending = exchanges.get(code);
  if (!pending) {
    pending = authApi
      .providerSession(provider, code)
      .then((response) => session.login(response.accessToken))
      .finally(() => {
        // Forgotten a moment later: a later visit with the same code tries (and fails) anew.
        setTimeout(() => exchanges.delete(code), 1000);
      });
    exchanges.set(code, pending);
  }
  return pending;
}

/**
 * Where a provider sign-in comes back (/login/google?code=…): the one-time code becomes the
 * app's session, then on to where the person was going (or to the profile, for a name).
 */
export function ProviderReturnPage() {
  const { provider } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const sessionState = useSession();
  const query = new URLSearchParams(location.search);
  const code = query.get('code');
  const returnTo = accountReturnPath(query.get('returnTo')) ?? '/lobbies';

  useEffect(() => {
    if (!isSignInProvider(provider) || !code) {
      navigate('/login', { replace: true });
      return;
    }
    let active = true;
    exchange(provider, code).catch(() => {
      if (!active) return;
      const back = new URLSearchParams({
        provider,
        error: 'expired',
        returnTo,
      });
      navigate(`/login?${back}`, { replace: true });
    });
    return () => {
      active = false;
    };
  }, [provider, code, returnTo, navigate]);

  const signedIn = sessionState.status === 'authenticated';
  const slow = useSlow(!signedIn);
  const name = isSignInProvider(provider) ? providerNames[provider] : '';
  const words = `Łączymy się z ${name}…`;
  return (
    <>
      {signedIn && <SignedIn returnTo={returnTo} leaving />}
      {slow ? (
        <SignInFrame title="Kończymy logowanie">
          <Waiting>{words}</Waiting>
        </SignInFrame>
      ) : (
        <QuietWait>{words}</QuietWait>
      )}
    </>
  );
}
