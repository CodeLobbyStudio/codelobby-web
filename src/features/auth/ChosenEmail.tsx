import { FormField } from '../../shared/components/FormField';
import { TransitionLink } from '../../shared/components/TransitionLink';

/**
 * The address typed on the screen before, with "Zmień". Still a field, only not to type in:
 * password managers find the name that goes with the password.
 */
export function ChosenEmail({
  email,
  returnTo,
  onChange,
}: {
  email: string;
  returnTo?: string;
  /** "Zmień" within the same screen; otherwise it leads to the first one. */
  onChange?: () => void;
}) {
  const change = {
    className: 'auth-change',
    'aria-label': 'Zmień adres e-mail',
  };
  return (
    <FormField
      className="auth-chosen"
      label="E-mail"
      name="email"
      type="email"
      autoComplete="username"
      readOnly
      tabIndex={-1}
      value={email}
      title={email}
      inputAction={
        onChange ? (
          <button type="button" {...change} onClick={onChange}>
            Zmień
          </button>
        ) : (
          <TransitionLink
            {...change}
            transition="page-transition-auth"
            to="/login"
            state={{ returnTo, email }}
          >
            Zmień
          </TransitionLink>
        )
      }
    />
  );
}
