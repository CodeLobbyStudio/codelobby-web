import { lobbyApi, type Lobby, type LobbySummary } from './lobbyApi';
import { factsInTime } from './lobbyFacts';
import { session } from '../auth/session';
import { aheadOf, fetchLobbyAhead } from './reviewAhead';

/**
 * What „Moje lobby” last showed, with whose it was: coming back to the page it is there at once,
 * and a lobby has its name before its page loads. Never shown to another account signed in later
 * in the same tab.
 */
let known: { user: number; list: LobbySummary[] } | undefined;

export function rememberLobbies(user: number, list: LobbySummary[]) {
  known = { user, list };
}

export function knownLobbies(user: number | null) {
  return known?.user === user ? known.list : undefined;
}

export function knownLobby(user: number | null, id: number) {
  return knownLobbies(user)?.find((item) => item.id === id);
}

const lists = aheadOf<LobbySummary[]>(4000);
/** How long the way back waits for a newer list than the one it already has. */
const NEWER_MS = 200;
const askForList = (user: number) =>
  lists.fetch(user, () => lobbyApi.list(new AbortController().signal));

/**
 * From a lobby back to „Moje lobby”: its list, so the lobby closes into its row there. A row that
 * already says of the lobby what its own page does is not waited for; one the list does not have yet
 * (the lobby was just made or joined) is waited for whole, there being nothing to close into.
 */
export async function fetchLobbiesAhead(
  user: number,
  id: number,
  lobby?: Pick<Lobby, 'status' | 'resultsPublished'>,
) {
  const newer = askForList(user).then((list) => rememberLobbies(user, list));
  const row = knownLobby(user, id);
  if (!row) return newer;
  if (
    lobby &&
    row.status === lobby.status &&
    row.resultsPublished === lobby.resultsPublished
  ) {
    // A failure shows when the list itself asks.
    newer.catch(() => undefined);
    return;
  }
  await Promise.race([
    newer,
    new Promise((resolve) => setTimeout(resolve, NEWER_MS)),
  ]);
}

/** Where the list stood when a lobby was opened from it, with the ended sessions all shown or not. */
let leftAt: { lobby: number; top: number; all: boolean } | undefined;

export function rememberListPlace(lobby: number, all: boolean) {
  leftAt = { lobby, top: window.scrollY, all };
}

/** For the way back from that lobby; `forget` once the list stands there again. */
export function listPlace(lobby: number | undefined, forget = false) {
  const place = leftAt?.lobby === lobby ? leftAt : undefined;
  if (forget) leftAt = undefined;
  return place;
}

/** Ended sessions shown at first; the rest on request (they only pile up). */
export const overShown = 5;

export const isLive = ({ status }: LobbySummary) =>
  status === 'ACTIVE' || status === 'WAITING';

/** The rows a list asks about before it comes up: the sessions going on, and the first ended ones. */
export const firstRows = (list: LobbySummary[]) => [
  ...list.filter(isLive),
  ...list.filter((item) => !isLive(item)).slice(0, overShown),
];

/** Lobbies never started stay on the list for good: at each reading only so many are asked about. */
const waitingAtOnce = 5;

/**
 * The rows asked about again at each reading of the list: those that may have changed. Of the ones
 * waiting to be started the newest each time, and the others in turn (`reading` counts them).
 */
export function askedAnew(list: LobbySummary[], reading: number) {
  const rows = firstRows(list);
  const waiting = rows.filter(({ status }) => status === 'WAITING');
  const others = waiting.slice(waitingAtOnce);
  if (others.length <= waitingAtOnce) return rows;
  const from = (reading * waitingAtOnce) % others.length;
  const asked = new Set([
    ...waiting.slice(0, waitingAtOnce),
    ...[...others, ...others].slice(from, from + waitingAtOnce),
  ]);
  return rows.filter((row) => row.status !== 'WAITING' || asked.has(row));
}

/** The list asked for as the site opened, for the page's first read. */
let early: Promise<LobbySummary[]> | undefined;
/** How many of its first rows are asked about at once, before anyone is known to be signed in. */
const EARLY_ROWS = 6;

/**
 * The site opened on „Moje lobby” (main.tsx): the list asked for beside the question who is signed
 * in, both needing only the session's new token, so call session.restoreEarly() first. What its
 * first rows say is asked for as soon as it is known which they are. Kept for a moment only, and
 * never past the session it was read with.
 */
export function askForLobbiesEarly() {
  const list = lobbyApi.list(new AbortController().signal);
  early = list;
  const drop = () => {
    if (early === list) early = undefined;
    ended();
  };
  const ended = session.subscribe(() => {
    if (session.getSnapshot().status === 'anonymous') drop();
  });
  list.then((rows) => {
    // From the answer on: who is signed in may take long to come on a slow connection.
    window.setTimeout(drop, 6000);
    for (const { id } of firstRows(rows).slice(0, EARLY_ROWS))
      fetchLobbyAhead(id).catch(() => undefined);
  }, drop);
}

/** For the page opening with the site: once, a moment later it is gone (React may ask twice). */
export function takeLobbiesEarly() {
  const list = early;
  if (list)
    window.setTimeout(() => {
      if (early === list) early = undefined;
    });
  return list;
}

/**
 * „Moje lobby” got ready before it is picked (the pointer on a link to it, another tab of the
 * section open): the list with what its first rows say, kept as the page's last one, so the page
 * comes up whole at once and not as an empty panel first. The page still asks for its own list as
 * it opens: this one may be from before something the person has just done. Nothing is shown; a
 * failure neither.
 */
export function warmLobbies(user: number) {
  return askForList(user)
    .then(async (list) => {
      await factsInTime(firstRows(list));
      rememberLobbies(user, list);
    })
    .catch(() => undefined);
}
