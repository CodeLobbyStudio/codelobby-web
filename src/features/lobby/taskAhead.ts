import type { EditableTask } from './lobbyApi';
import { lobbyApi } from './lobbyApi';

/**
 * A saved task fetched ahead for its wizard: as the pointer or the focus comes onto it on
 * „Moje zadania” (before the click), so opening it does not wait for the server.
 */
const ahead = new Map<
  number,
  { task: Promise<EditableTask>; at: number; got?: EditableTask }
>();

/** How long a task fetched ahead may be used: a moment, so it is never an old version. */
const fresh = 15_000;

export function fetchTaskAhead(id: number) {
  const known = ahead.get(id);
  if (known && performance.now() - known.at < fresh) return known.task;
  const task = lobbyApi.taskForEdit(id, new AbortController().signal);
  const entry: { task: Promise<EditableTask>; at: number; got?: EditableTask } =
    { task, at: performance.now() };
  task.then(
    (got) => {
      entry.got = got;
    },
    // A failure shows when the page asks for it (it asks again then).
    () => {
      if (ahead.get(id) === entry) ahead.delete(id);
    },
  );
  ahead.set(id, entry);
  return task;
}

/**
 * The task fetched ahead if it has already come (the click on it waited for it): its wizard then
 * stands in the page's first picture, not behind a loading line for a moment.
 */
export function peekTaskAhead(id: number) {
  const known = ahead.get(id);
  return known && performance.now() - known.at < fresh ? known.got : undefined;
}

/** A task just saved: what was fetched of it ahead is an old version now. */
export function forgetTaskAhead(id: number) {
  ahead.delete(id);
}

/**
 * The task fetched ahead, if it is fresh. It stays a moment after it is taken (the page may ask
 * twice while it starts), then the next opening asks the server again.
 */
export function takeTaskAhead(id: number): Promise<EditableTask> | undefined {
  const known = ahead.get(id);
  if (!known || performance.now() - known.at >= fresh) return undefined;
  window.setTimeout(() => {
    if (ahead.get(id) === known) ahead.delete(id);
  }, 1000);
  return known.task;
}
