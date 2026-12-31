import { apiBaseUrl } from '../../shared/api/config';

/**
 * Signing in with a provider (Google, GitHub) the way web apps with a server do: the button
 * takes the whole tab to the backend, which sends it on to the provider; after the person picks
 * an account the backend signs them in and sends the tab back to /login/<provider> with a
 * one-time code, which the page trades for its session. No provider token reaches the browser.
 */
export type SignInProvider = 'google' | 'microsoft' | 'github';

export const providerNames: Record<SignInProvider, string> = {
  google: 'Google',
  microsoft: 'Microsoft',
  github: 'GitHub',
};

/** The order of the buttons: Google, Microsoft (universities' Microsoft 365), GitHub. */
export const providerOrder: readonly SignInProvider[] = [
  'google',
  'microsoft',
  'github',
];

/** The providers this build offers (VITE_SIGN_IN_PROVIDERS, e.g. "google,microsoft,github"). */
export const enabledProviders = new Set(
  (import.meta.env.VITE_SIGN_IN_PROVIDERS ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter((name): name is SignInProvider => name in providerNames),
);

/** Only those (the server has their keys), in the order of the buttons. */
export const offeredProviders = providerOrder.filter((provider) =>
  enabledProviders.has(provider),
);
export const anyProvider = offeredProviders.length > 0;

export function isSignInProvider(name: unknown): name is SignInProvider {
  return typeof name === 'string' && name in providerNames;
}

/** Where the button sends the tab: the backend's start, with this page's address and the way back. */
export function providerStartUrl(
  provider: SignInProvider,
  returnTo: string,
  acceptedTerms = false,
) {
  const query = new URLSearchParams({
    origin: window.location.origin,
    returnTo,
    // The page said that making an account accepts the terms.
    ...(acceptedTerms && { terms: 'true' }),
  });
  return `${apiBaseUrl.replace(/\/$/, '')}/auth/${provider}/start?${query}`;
}

/** Leaves the app for the provider (a full navigation, so the tab really goes there). */
export function leaveFor(url: string) {
  window.location.assign(url);
}

/** Why the provider sign-in came back without signing in, in the page's words. */
export function providerErrorMessage(
  provider: SignInProvider,
  reason: string | null,
) {
  const name = providerNames[provider];
  switch (reason) {
    case 'cancelled':
      return '';
    case 'email':
      return `Konto ${name} nie ma potwierdzonego adresu e-mail.`;
    // The address here was signed in to with another account there before: it may have changed hands.
    case 'other-account':
      return `Ten adres e-mail jest już połączony z innym kontem ${name}. Zaloguj się tamtym kontem albo adresem e-mail.`;
    case 'expired':
      return `Logowanie przez ${name} wygasło albo zostało przerwane. Spróbuj ponownie.`;
    default:
      return `Nie udało się zalogować przez ${name}. Spróbuj ponownie.`;
  }
}
