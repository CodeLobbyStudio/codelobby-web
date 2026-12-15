import { session } from '../features/auth/session';
import {
  loadCreateLobbyPage,
  loadEditTaskPage,
} from '../features/lobby/createLobbyModule';
import { askForLobbiesEarly } from '../features/lobby/lobbyAhead';
import { loadSubmissionReviewPage } from '../features/lobby/reviewAhead';
import { fetchTaskAhead } from '../features/lobby/taskAhead';
import { editorFontFace } from '../features/workspace/editorFont';
import { fetchWorkspaceAhead } from '../features/lobby/workspaceAhead';

/**
 * What the page the site was opened on needs, asked for before the first picture is made and all
 * at once: who is signed in, the page's own code (an editor's is the biggest there is) and its
 * first data. Left to the page, each would wait for the one before it: the session, then the
 * code, then the data. Typed addresses and, above all, a refresh in the middle of a session.
 */
export function askForWhatThePageNeeds(pathname: string) {
  // First: what follows joins this renewal of the session, and must not start one of its own.
  void session.restoreEarly();
  // Nobody signed in here: the page will only send them to sign in.
  if (session.getSnapshot().status === 'anonymous') return;
  const path = pathname.replace(/\/+$/, '');
  const task = /^\/lobbies\/(\d+)\/tasks\/(\d+)$/.exec(path);
  const saved = /^\/profile\/tasks\/(\d+)$/.exec(path);
  const quietly = (work: Promise<unknown>) => void work.catch(() => undefined);
  if (path === '/lobbies') askForLobbiesEarly();
  else if (task) quietly(fetchWorkspaceAhead(Number(task[1]), Number(task[2])));
  else if (/^\/lobbies\/\d+\/submissions\/\d+$/.test(path))
    quietly(loadSubmissionReviewPage());
  else if (path === '/lobbies/new' || path === '/profile/tasks/new')
    quietly(loadCreateLobbyPage());
  else if (saved) {
    quietly(loadEditTaskPage());
    quietly(fetchTaskAhead(Number(saved[1])));
  } else return;
  // Each of these pages has code on it: its font is asked for now, so the code is drawn in it from
  // the start and not in a stand-in first.
  if (path !== '/lobbies')
    quietly(Promise.resolve(document.fonts?.load(editorFontFace)));
}
