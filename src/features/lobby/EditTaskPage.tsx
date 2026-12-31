import { useCallback, useState } from 'react';
import { useParams } from 'react-router-dom';
import { taskMorph } from '../../app/pages/profile/taskMorph';
import { ApiError } from '../../shared/api/http';
import { LoadFailed } from '../../shared/components/LoadFailed';
import { Icon } from '../../shared/components/Icon';
import { LoadingIndicator } from '../../shared/components/LoadingIndicator';
import { TransitionLink } from '../../shared/components/TransitionLink';
import CreateLobbyPage from './CreateLobbyPage';
import { lobbyApi, positiveId } from './lobbyApi';
import { peekTaskAhead, takeTaskAhead } from './taskAhead';
import { useLobbyResource } from './useLobbyRequest';
import './lobby.css';

/** Loads a saved task and opens it in the task creator for editing. */
export default function EditTaskPage() {
  const id = positiveId(useParams().taskId);
  const read = useCallback(
    (signal: AbortSignal) =>
      id === null
        ? Promise.reject(new ApiError('TASK_NOT_FOUND', 404))
        : (takeTaskAhead(id) ?? lobbyApi.taskForEdit(id, signal)),
    [id],
  );
  // Come by a click that waited for the task: it is here from the first render.
  const [first] = useState(() => (id === null ? undefined : peekTaskAhead(id)));
  const { data, error, refresh } = useLobbyResource(
    read,
    undefined,
    undefined,
    undefined,
    undefined,
    first,
  );

  if (error) {
    return (
      <section className="lobby-page" aria-labelledby="lobby-title">
        <LoadFailed message={error} onRetry={refresh} />
        <TransitionLink
          className="lobby-back-link"
          to="/profile/tasks"
          transition={taskMorph}
        >
          <Icon name="arrowLeft" /> Wróć do moich zadań
        </TransitionLink>
      </section>
    );
  }
  if (!data) return <LoadingIndicator label="Ładowanie zadania…" />;
  return <CreateLobbyPage key={data.id} mode="task" task={data} />;
}
