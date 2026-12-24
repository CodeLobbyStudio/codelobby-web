import { useCallback } from 'react';
import { gradePending } from './gradeText';
import { lobbyApi } from './lobbyApi';
import { useLobbyResource } from './useLobbyRequest';
import { lobbyPollMs, type LobbyLive } from './useLobbyEvents';

/** One's own grade, loaded as the results come and again with every event of the lobby. */
export function useSubmissionGrade(
  lobbyId: number,
  submissionId: number,
  live?: LobbyLive,
) {
  const load = useCallback(
    (signal: AbortSignal) =>
      lobbyApi.submissionGrade(lobbyId, submissionId, signal),
    [lobbyId, submissionId],
  );
  return useLobbyResource(
    load,
    lobbyPollMs(4000, live),
    gradePending,
    undefined,
    live?.version,
  );
}
