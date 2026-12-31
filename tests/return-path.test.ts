import { expect, it } from 'vitest';
import { accountProblem } from '../src/app/pages/accountAction';
import { accountReturnPath } from '../src/features/auth/returnPath';
import { ApiError } from '../src/shared/api/http';

it.each([
  '/lobbies/17/submissions/4',
  '/lobbies/17/tasks/8',
  '/profile/tasks/12',
  '/profile/account/email',
  '/profile/account/password',
  '/profile/account/sessions',
  '/lobbies/join?code=ABCD1234',
])('comes back to %s after signing in', (path) => {
  expect(accountReturnPath(path)).toBe(path);
});

it('never opens the deletion of an account for whoever signs in', () => {
  expect(accountReturnPath('/profile/privacy/delete')).toBe('/profile/privacy');
});

it.each([
  'https://example.com/lobbies',
  '//example.com/lobbies',
  '/lobbies/17/submissions',
  '/lobbies/17/submissions/4/../../x',
  '/profile/account/other',
])('does not go to %s', (path) => {
  expect(accountReturnPath(path)).toBeUndefined();
});

it('says why a change of the account failed when it was not the person’s doing', () => {
  expect(accountProblem(new ApiError('NETWORK_ERROR', 0))).toMatch(
    /^Nie można połączyć się z serwerem\./,
  );
  expect(accountProblem(new ApiError('INTERNAL_SERVER_ERROR', 500))).toBe(
    'Serwer jest chwilowo niedostępny. Spróbuj ponownie za chwilę.',
  );
  expect(accountProblem(new ApiError('RATE_LIMIT_EXCEEDED', 429))).toBe(
    'Za dużo prób w krótkim czasie. Spróbuj ponownie za chwilę.',
  );
});
