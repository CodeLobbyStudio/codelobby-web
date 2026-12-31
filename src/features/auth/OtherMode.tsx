import { TransitionLink } from '../../shared/components/TransitionLink';
import type { SignInStep } from './steps';

/**
 * The server did not say whether the address has an account: the way from signing in to a new
 * account, and back.
 */
export function OtherMode({
  register,
  step: { returnTo, email, unsure, noCodes },
}: {
  register: boolean;
  step: SignInStep;
}) {
  return (
    <p className="auth-switch">
      <span>{register ? 'Masz już konto?' : 'Nie masz jeszcze konta?'}</span>
      <TransitionLink
        transition="page-transition-auth"
        to={register ? '/login/password' : '/register/password'}
        state={{ returnTo, email, unsure, noCodes }}
      >
        {register ? 'Zaloguj się' : 'Załóż konto'}
      </TransitionLink>
    </p>
  );
}
