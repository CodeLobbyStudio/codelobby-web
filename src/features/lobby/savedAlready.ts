import { ApiError } from '../../shared/api/http';
import {
  lobbyApi,
  type EditableTask,
  type JavaTaskInput,
  type TaskFile,
  type TaskReference,
} from './lobbyApi';

/** The answer never came: the server may well have done what it was asked for. */
export function answerLost(failure: unknown) {
  return (
    failure instanceof ApiError &&
    (['TIMEOUT', 'NETWORK_ERROR'].includes(failure.code) ||
      [502, 504].includes(failure.status))
  );
}

type Content = {
  title: string;
  description: string;
  files: TaskFile[];
  references: TaskReference[];
};

/** What the author wrote, the same text for the same task, in whatever order its files come. */
function contentText({ title, description, files, references }: Content) {
  const byPath = (a: { path: string }, b: { path: string }) =>
    a.path < b.path ? -1 : 1;
  return JSON.stringify([
    title,
    description,
    files
      .map(({ path, type, content }) => ({ path, type, content }))
      .sort(byPath),
    references.map(({ label, anchor, files: own }) => [
      label,
      anchor,
      own.map(({ path, content }) => ({ path, content })).sort(byPath),
    ]),
  ]);
}

/** A saved task and the wizard's form of it, or two readings of one task: the same in content. */
export function sameContent(
  saved: EditableTask,
  other: EditableTask | JavaTaskInput,
) {
  const content =
    'files' in other
      ? other
      : {
          title: other.title,
          description: other.description,
          files: other.languages[0]?.files ?? [],
          references: other.languages[0]?.javaReferences ?? [],
        };
  return contentText(saved) === contentText(content);
}

/** The task a lost answer was about, if the server has saved it: not to be saved a second time. */
export async function taskSavedAlready(
  input: JavaTaskInput,
  signal: AbortSignal,
) {
  // The newest first.
  const { tasks } = await lobbyApi.ownedTasks(0, signal);
  const newest = tasks.find(({ title }) => title === input.title);
  if (!newest) return undefined;
  const saved = await lobbyApi.taskForEdit(newest.id, signal);
  return sameContent(saved, input) ? saved.id : undefined;
}

/** The same for a lobby: one of this name that was not there before it was asked for. */
export async function lobbyMadeAlready(
  name: string,
  before: ReadonlySet<number>,
  signal: AbortSignal,
) {
  const lobbies = await lobbyApi.list(signal);
  return lobbies.find(
    (lobby) =>
      lobby.role === 'HOST' &&
      lobby.status === 'WAITING' &&
      lobby.name === name &&
      !before.has(lobby.id),
  )?.id;
}
