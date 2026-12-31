import { ApiError } from '../../shared/api/http';
import { later, nextMessage } from './later';

/** Why a sign-in request failed, in the page's words. */
export function failureMessage(failure: unknown) {
  const again = 'Nie udało się wykonać operacji. Spróbuj ponownie.';
  if (!(failure instanceof ApiError)) return again;
  if (failure.status >= 500)
    return 'Serwer jest chwilowo niedostępny. Spróbuj ponownie za chwilę.';
  switch (failure.code) {
    case 'SESSION_REJECTED':
      return 'Nie udało się potwierdzić logowania. Zaloguj się ponownie.';
    case 'EMAIL_ALREADY_EXISTS':
      return 'Ten adres e-mail ma już konto.';
    case 'EMAIL_DISPOSABLE':
      return 'Adresy jednorazowe (np. 10minutemail) nie są obsługiwane. Podaj swój stały adres e-mail.';
    case 'EMAIL_NOT_DELIVERABLE':
      return 'Na ten adres nie da się wysłać wiadomości. Podaj swój prawdziwy adres e-mail.';
    case 'EMAIL_SENT_RECENTLY':
      return `Wiadomość na ten adres poszła przed chwilą. Następną wyślemy najwcześniej ${later(failure.retryAfterMs)}.`;
    case 'EMAIL_DAILY_LIMIT':
      return `Na ten adres wysłaliśmy już dużo wiadomości. ${nextMessage(failure.retryAfterMs)}`;
    case 'INVALID_PASSWORD':
      return 'Hasło jest za długie. Użyj najwyżej 72 znaków, a z polskimi literami lub emoji mniej.';
    case 'VALIDATION_ERROR':
    case 'INVALID_REQUEST_BODY':
      return 'Sprawdź adres e-mail i hasło.';
    case 'TIMEOUT':
      return 'Serwer nie odpowiedział na czas. Sprawdź połączenie i spróbuj ponownie.';
    case 'NETWORK_ERROR':
      return 'Nie można połączyć się z serwerem. Sprawdź połączenie i spróbuj ponownie.';
    case 'INVALID_RESPONSE':
      return 'Serwer zwrócił nieprawidłową odpowiedź. Spróbuj ponownie później.';
  }
  if (failure.status === 429)
    return `Za dużo prób w krótkim czasie. Spróbuj ponownie ${later(failure.retryAfterMs)}.`;
  return again;
}

/** Something about the address itself: said under its field. */
export function addressProblem(failure: unknown) {
  if (!(failure instanceof ApiError)) return undefined;
  if (
    failure.code === 'EMAIL_DISPOSABLE' ||
    failure.code === 'EMAIL_NOT_DELIVERABLE'
  )
    return failureMessage(failure);
  if (
    failure.code === 'VALIDATION_ERROR' ||
    failure.code === 'INVALID_REQUEST_BODY'
  )
    return 'Podaj poprawny adres e-mail.';
  return undefined;
}
