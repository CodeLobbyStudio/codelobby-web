import type { ReactNode } from 'react';
import { SwapText } from '../../shared/components/SwapText';

/**
 * The words of a main sign-in button. While its request runs they cross-fade into a small
 * spinner and "Wysyłanie…" (or another busy label), and back: both stand centred in the button,
 * so neither the button nor the words around the spinner move. The button itself only has to be
 * disabled meanwhile (one request at a time).
 */
export function AuthButtonLabel({
  busy,
  busyLabel = 'Wysyłanie…',
  swapKey = 'idle',
  children,
}: {
  busy: boolean;
  busyLabel?: string;
  /** When the words change for another reason (e.g. "Zaloguj się" / "Załóż konto"). */
  swapKey?: string;
  children: ReactNode;
}) {
  return (
    <span className="auth-button-label">
      <SwapText
        swapKey={busy ? 'busy' : swapKey}
        layerClassName="auth-button-layer"
      >
        {busy ? (
          <>
            <span className="auth-spinner" aria-hidden="true" />
            {busyLabel}
          </>
        ) : (
          children
        )}
      </SwapText>
    </span>
  );
}
