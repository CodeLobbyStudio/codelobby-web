import { Icon } from '../../shared/components/Icon';

/**
 * "Pokaż hasło" in a password field: the password shows at once; the eye fades into the crossed
 * eye (both are there, one at a time visible).
 */
export function PasswordToggle({
  visible,
  disabled,
  onToggle,
}: {
  visible: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className="auth-password-toggle"
      aria-label={visible ? 'Ukryj hasło' : 'Pokaż hasło'}
      disabled={disabled}
      onClick={onToggle}
    >
      <span
        className="auth-password-icons"
        data-visible={visible ? '' : undefined}
        aria-hidden="true"
      >
        <Icon name="eye" className="auth-password-eye" />
        <Icon name="eyeOff" className="auth-password-eye-off" />
      </span>
    </button>
  );
}
