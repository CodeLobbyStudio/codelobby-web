import { useEffect, useRef, useState } from 'react';
import { later, nextMessage } from '../../features/auth/later';
import { ApiError } from '../../shared/api/http';

/** What a refused change means, in words. */
export function accountProblem(failure: unknown) {
  if (failure instanceof ApiError) {
    switch (failure.code) {
      case 'PASSWORD_INCORRECT':
        return 'Nieprawidłowe hasło.';
      case 'EMAIL_ALREADY_EXISTS':
        return 'Ten adres e-mail jest już używany przez inne konto.';
      case 'EMAIL_UNCHANGED':
        return 'To jest już adres Twojego konta.';
      case 'EMAIL_DISPOSABLE':
        return 'Nie można użyć jednorazowego adresu e-mail. Podaj swój stały adres.';
      case 'EMAIL_NOT_DELIVERABLE':
        return 'Nie możemy wysłać wiadomości na ten adres. Sprawdź, czy jest poprawny.';
      case 'EMAIL_SENT_RECENTLY':
        return 'Link został już wysłany. O nowy możesz poprosić za minutę.';
      case 'EMAIL_DAILY_LIMIT':
        return `Na ten adres wysłaliśmy już dużo wiadomości. ${nextMessage(failure.retryAfterMs)}`;
      case 'CONFIRMATION_MISMATCH':
        return 'Wpisany adres nie zgadza się z adresem konta.';
      case 'VALIDATION_ERROR':
        return 'Sprawdź wpisane dane.';
      case 'INVALID_PASSWORD':
        return 'Hasło jest za długie. Użyj najwyżej 72 znaków, a z polskimi literami lub emoji mniej.';
      case 'NETWORK_ERROR':
        return 'Nie można połączyć się z serwerem. Sprawdź połączenie i spróbuj ponownie.';
      case 'TIMEOUT':
        return 'Serwer nie odpowiedział na czas. Operacja może nadal trwać, spróbuj ponownie za chwilę.';
    }
    if (failure.status === 429)
      return `Za dużo prób w krótkim czasie. Spróbuj ponownie ${later(failure.retryAfterMs)}.`;
    if (failure.status >= 500)
      return 'Serwer jest chwilowo niedostępny. Spróbuj ponownie za chwilę.';
  }
  return 'Coś poszło nie tak. Spróbuj ponownie.';
}

/** One request at a time, cancelled when the component goes; failures become words. */
export function useAccountAction() {
  const request = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  useEffect(() => () => request.current?.abort(), []);

  async function run(action: (signal: AbortSignal) => Promise<void>) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setProblem('');
    try {
      await action(controller.signal);
    } catch (failure) {
      if (!controller.signal.aborted) setProblem(accountProblem(failure));
    } finally {
      if (!controller.signal.aborted) {
        request.current = null;
        setBusy(false);
      }
    }
  }

  return { busy, problem, setProblem, run };
}
