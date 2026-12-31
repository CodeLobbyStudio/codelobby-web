/** How many places a lobby can have (the host's one included) and how long a session can take. */
export const seatLimits = { min: 2, max: 20 };
export const minuteLimits = { min: 5, max: 120 };

/** Where a lobby's task comes from: written now, or one saved before. */
export type TaskSource = 'new' | 'saved';
/** Where a new task starts: from the example, or from nothing. */
export type TaskStart = 'example' | 'blank';

type SessionSettings = {
  seats: number;
  minutes: number;
  source: TaskSource;
  start: TaskStart;
};

const storageKey = 'codelobby.lobby.settings';

/**
 * The first lobby: every place there is, so nobody is left out (people keep what is already
 * chosen), half an hour, and a task made from the example (easier than from nothing).
 */
const firstLobby: SessionSettings = {
  seats: seatLimits.max,
  minutes: 30,
  source: 'new',
  start: 'example',
};

function within(value: unknown, limits: { min: number; max: number }) {
  return (
    Number.isInteger(value) &&
    Number(value) >= limits.min &&
    Number(value) <= limits.max
  );
}

/** What a new lobby starts from: the last one made in this browser. */
export function sessionDefaults(): SessionSettings {
  try {
    const stored = JSON.parse(
      localStorage.getItem(storageKey) ?? 'null',
    ) as Partial<SessionSettings> | null;
    if (
      !stored ||
      !within(stored.seats, seatLimits) ||
      !within(stored.minutes, minuteLimits)
    )
      return firstLobby;
    return {
      seats: Number(stored.seats),
      minutes: Number(stored.minutes),
      source: stored.source === 'saved' ? 'saved' : 'new',
      start: stored.start === 'blank' ? 'blank' : 'example',
    };
  } catch {
    return firstLobby;
  }
}

/** A lobby was made: the next one starts from its places, time and kind of task. */
export function rememberSession(settings: SessionSettings) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(settings));
  } catch {
    // Without storage the next lobby starts from the usual values.
  }
}
