import { useCallback, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { RunWorkspacePage } from '../workspace/RunWorkspacePage';
import { TaskWorkspace } from '../workspace/TaskWorkspace';
import { lobbyApi, positiveId, type Lobby } from './lobbyApi';
import {
  dropLobbyAhead,
  fetchLobbyAhead,
  peekLobbyAhead,
  takeLobbyAhead,
} from './reviewAhead';
import { unchangedAsBefore, useLobbyResource } from './useLobbyRequest';
import { WrongAddress } from './WrongAddress';
import {
  noteSaving,
  peekWorkspaceAhead,
  takeWorkspaceAhead,
  workspaceOnceSaved,
} from './workspaceAhead';
import type { RunSnapshot } from '../workspace/runTypes';

const activeSession = (lobby: Lobby) => lobby.status === 'ACTIVE';

export default function LobbyWorkspacePage() {
  const params = useParams();
  const lobbyId = positiveId(params.lobbyId);
  const taskId = positiveId(params.taskId);
  if (lobbyId === null || taskId === null)
    return (
      <WrongAddress
        title="Nieprawidłowy adres zadania."
        lobbyId={lobbyId}
        back="Wróć do lobby"
      />
    );
  return (
    <LobbyWorkspace
      key={`${lobbyId}/${taskId}`}
      lobbyId={lobbyId}
      taskId={taskId}
    />
  );
}

/**
 * The editor of a task as it is drawn out of sight from the lobby's room (DrawnAhead). The task itself is not asked
 * for, which would mark it as opened: only its title is known, the rest stands for what a task has.
 */
export function TaskAhead({ title }: { title: string }) {
  return (
    <section className="workspace-page">
      <TaskWorkspace
        preview
        title={title}
        description={sampleDescription}
        files={sampleFiles}
        onEdit={() => {}}
        exit={{ to: '/lobbies', label: 'Wyjdź do lobby', confirm: true }}
        seconds={2700}
        draftMessage="Kod zapisany"
        draftTone="saved"
        onRun={() => {}}
        submission={{ pending: false, error: '', confirm: () => {} }}
        results={null}
      />
    </section>
  );
}

const sampleDescription = `Napisz metodę, która dla podanych danych policzy i zwróci wynik.

## Parametry
Tekst albo tablica liczb do sprawdzenia, może być pusta.

## Zwraca
Liczbę całkowitą, a gdy nie ma odpowiedzi: -1.

## Ograniczenia
- Długość danych: od 0 do 100 000
- Liczby od -1000 do 1000`;
const sampleFiles = [
  {
    path: 'src/Solution.java',
    role: 'EDITABLE' as const,
    content: 'public class Solution {\n}\n',
  },
];

function LobbyWorkspace({
  lobbyId,
  taskId,
}: {
  lobbyId: number;
  taskId: number;
}) {
  // Fetched ahead from the lobby's room: the editor stands in the page's first picture.
  const [ahead] = useState(() => peekWorkspaceAhead(lobbyId, taskId));
  const load = useCallback(
    (signal: AbortSignal) =>
      takeWorkspaceAhead(lobbyId, taskId) ??
      workspaceOnceSaved(lobbyId, taskId, signal),
    [lobbyId, taskId],
  );
  // The room's own answer, kept at the click on the task: who looks (the host only previews) is
  // known in the first picture, not five seconds later.
  const [room] = useState(() => {
    const kept = peekLobbyAhead(lobbyId);
    // Taken, so it is gone a moment later: the way back to the room asks for the lobby anew.
    void takeLobbyAhead(lobbyId)?.catch(() => undefined);
    return kept;
  });
  // Asked again every five seconds, mostly to hear the same: the editor is then left as it is.
  const status = useMemo(
    () =>
      unchangedAsBefore(
        (signal: AbortSignal) => lobbyApi.details(lobbyId, signal),
        room,
      ),
    [lobbyId, room],
  );
  const lobby = useLobbyResource(
    status,
    5000,
    activeSession,
    // Opened straight from its address nothing is known yet: asked at once, beside the task, or
    // the host's mark would come into the bar five seconds later.
    room && 5000,
    undefined,
    room,
  ).data;
  const saveDraft = useCallback(
    (snapshot: RunSnapshot, revision: number, keepalive: boolean) => {
      const save = lobbyApi.saveDraft(
        lobbyId,
        taskId,
        snapshot,
        revision,
        keepalive,
      );
      // Known to whoever opens the task again before this save is there.
      noteSaving(lobbyId, taskId, save);
      return save;
    },
    [lobbyId, taskId],
  );
  const reread = useCallback(
    (signal: AbortSignal) => lobbyApi.workspace(lobbyId, taskId, signal),
    [lobbyId, taskId],
  );
  return (
    <RunWorkspacePage
      scope={[lobbyId, taskId]}
      load={load}
      initial={ahead}
      execute={(snapshot, signal) =>
        lobbyApi.run(lobbyId, taskId, snapshot, signal)
      }
      submit={(snapshot, signal) =>
        lobbyApi
          .submitSolution(lobbyId, taskId, snapshot, signal)
          // Whatever was kept of the lobby is from before the hand-in.
          .finally(() => dropLobbyAhead(lobbyId))
      }
      saveDraft={saveDraft}
      reread={reread}
      sessionEnded={lobby?.status === 'FINISHED' || lobby?.status === 'CLOSED'}
      endsAt={lobby?.endsAt ? Date.parse(lobby.endsAt) : undefined}
      hostPreview={lobby?.role === 'HOST'}
      exit={{
        to: `/lobbies/${lobbyId}`,
        label: 'Wyjdź do lobby',
        confirm: true,
        ahead: () => fetchLobbyAhead(lobbyId),
      }}
    />
  );
}
