import { session } from '../auth/session';
import { lobbyApi, type OwnedTasks } from './lobbyApi';
import { aheadOf, inTime } from './reviewAhead';

/**
 * „Moje zadania” got ready before it is opened (from a task's wizard, from the profile's switch): with its tasks in
 * the first picture, the page change goes straight to where they stand. Coming a moment later, they made the panel
 * grow by itself under the panel the change was drawing, and the page was laid out anew for every picture.
 */
const lists = aheadOf<OwnedTasks>(4000);

/** The page of the list a task was opened from: coming back from it, the list opens there. */
let openedFrom: { user?: number; page: number } | undefined;

const userNow = () => session.getCurrentUser()?.id;

export function noteTaskOpened(page: number) {
  openedFrom = { user: userNow(), page };
}

/** Come back to: another way to the list, later on, opens its first page. */
export function forgetTaskOpened() {
  openedFrom = undefined;
}

export const pageToOpen = () =>
  openedFrom && openedFrom.user === userNow() ? openedFrom.page : 0;

/** One person's page of the list: somebody else signed in meanwhile has their own. */
const place = (page: number) => (userNow() ?? 0) * 10_000 + page;

export function fetchTaskListAhead(page = pageToOpen()) {
  return lists.fetch(place(page), () =>
    lobbyApi.ownedTasks(page, new AbortController().signal, ''),
  );
}

export const peekTaskList = (page: number) => lists.peek(place(page));
export const takeTaskList = (page: number) => lists.take(place(page));
/** A task has been saved, copied or deleted. */
export const dropTaskLists = () => lists.clear();

/** After a task is saved: the list with it, before the way back to it (not waited for long). */
export function taskListAnew() {
  dropTaskLists();
  return inTime(fetchTaskListAhead());
}
