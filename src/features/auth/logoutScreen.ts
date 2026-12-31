import type { Location } from 'react-router-dom';
import { isRecord } from '../../shared/api/http';

/** The screen that asks before signing out (LogoutPage). */
export const LOGOUT_PATH = '/logout';

/**
 * Opened with "Wyloguj się" in the header, that screen comes over the page it was opened on. The
 * page stays (covered, with everything typed in it and its own state), so "Anuluj" goes back to it
 * as it was, scrolled where it was.
 */
export type LogoutOver = { background: Location; scrollY: number };

/** The page the sign-out screen covers, when it was opened over one. */
export function logoutOver(location: Location): LogoutOver | undefined {
  const state: unknown = location.state;
  if (location.pathname !== LOGOUT_PATH || !isRecord(state)) return undefined;
  const { background, scrollY } = state;
  if (
    !isRecord(background) ||
    typeof background.pathname !== 'string' ||
    typeof background.key !== 'string' ||
    background.pathname === LOGOUT_PATH
  )
    return undefined;
  return {
    background: background as unknown as Location,
    scrollY: typeof scrollY === 'number' && scrollY > 0 ? scrollY : 0,
  };
}
