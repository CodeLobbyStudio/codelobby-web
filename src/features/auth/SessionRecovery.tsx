import { Button } from '../../shared/components/Button';
import { session } from './session';
import { keepPanel } from './sheet';
import { SignInFrame } from './SignInFrame';

export function SessionRecovery() {
  return (
    <SignInFrame title="Brak połączenia">
      <p className="auth-lead" role="alert">
        Nie można połączyć się z serwerem. Sprawdź połączenie i spróbuj
        ponownie.
      </p>
      <div className="logout-actions">
        <Button
          onClick={() => {
            keepPanel();
            void session.restore();
          }}
        >
          Spróbuj ponownie
        </Button>
        <Button
          variant="secondary"
          className="auth-outline-button"
          onClick={() => session.logout()}
        >
          Wróć do logowania
        </Button>
      </div>
    </SignInFrame>
  );
}
