import type { UserProfile } from '../../../features/auth/api/profileApi';
import {
  enabledProviders,
  providerNames,
  providerOrder,
} from '../../../features/auth/providerSignIn';
import { avatarTones } from '../../../shared/avatar';

/** "Anna Kowalska"; empty while the account has no name yet. */
export function displayName(user: UserProfile) {
  return [user.firstName, user.lastName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ');
}

/** The person's colour, as in a lobby's list (the same for the same account everywhere). */
export function avatarTone(user: UserProfile) {
  return avatarTones[user.id % avatarTones.length];
}

/** The role the account knows of: a student of a verified university. */
export function userRole(user: UserProfile) {
  return user.academic?.student ? 'Student' : undefined;
}

/** The names of the accounts one can sign in with, as this build offers them. */
function providers() {
  const names = providerOrder
    .filter((provider) => enabledProviders.has(provider))
    .map((provider) => providerNames[provider]);
  return names.length ? names : ['Google', 'GitHub'];
}

/** "Google, GitHub lub kodem z e-maila": the ways in other than a password. */
export function providerList() {
  return `${providers().join(', ')} lub kodem z e-maila`;
}

/** "Google lub GitHub". */
export function anyProvider() {
  return providers().join(' lub ');
}

/** The providers of this build by the name the server gives them: GOOGLE is Google. */
const byMethod = new Map(
  providerOrder.map((provider) => [
    provider.toUpperCase(),
    providerNames[provider],
  ]),
);

/** "Hasło, Google, kod z e-maila": a code always works, also with no password and no provider. */
export function signInWays(methods: string[]) {
  return [
    ...(methods.includes('PASSWORD') ? ['hasło'] : []),
    ...methods.flatMap((method) => byMethod.get(method) ?? []),
    'kod z e-maila',
  ]
    .join(', ')
    .replace(/^./, (letter) => letter.toUpperCase());
}

/** The offered providers this account has not been signed in with yet. */
export function missingProviders(methods: string[]) {
  return providerOrder
    .filter(
      (provider) =>
        enabledProviders.has(provider) &&
        !methods.includes(provider.toUpperCase()),
    )
    .map((provider) => providerNames[provider]);
}
