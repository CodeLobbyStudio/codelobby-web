import { TransitionLink } from '../../shared/components/TransitionLink';

/** Keeps "i" and "z" with the next word: no lone letter at a line's end (Polish typesetting). */
const nbsp = '\u00a0';

/**
 * At the foot of the screens that may make an account, as GitHub, Notion or Linear do: going on
 * accepts the terms (the backend records which version and when). The privacy policy is
 * information, not something to accept: data is processed to provide the service.
 */
export function TermsNote() {
  return (
    <p className="auth-terms">
      Zakładając konto, akceptujesz{' '}
      <TransitionLink to="/regulamin">Regulamin</TransitionLink> i{nbsp}
      potwierdzasz zapoznanie się z{nbsp}
      <TransitionLink to="/polityka-prywatnosci">
        Polityką prywatności
      </TransitionLink>
      .
    </p>
  );
}
