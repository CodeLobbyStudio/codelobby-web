import { ApiError } from '../../shared/api/http';
import { anchorKey, lobbyApi, lobbyError, type SpeedRanking } from './lobbyApi';

/** A task whose ranking could not be prepared from its references, and why. */
export type RankingProblem = {
  taskId: number;
  title: string;
  message: string;
  /** The task itself is at fault: the lobby has its own copy of it, so asking again changes nothing. */
  lasting: boolean;
};

const lastingCodes = [
  'RANKING_REFERENCE_REJECTED',
  'RANKING_TESTS_REQUIRED',
  'RANKING_TESTS_BROKEN',
  'RANKING_TESTS_TOO_LARGE',
  'RANKING_REFERENCE_TOO_SLOW',
];

export type RankingsPrepared = {
  problem?: RankingProblem;
  /** Some task has a ranking: without references there is nothing to prepare, and none after it. */
  any: boolean;
};

/** One preparation per lobby at a time: the stage's early one and „Rozpocznij sesję” share it. */
const runs = new Map<number, Promise<RankingsPrepared>>();

const withReferences = (task: SpeedRanking) =>
  !!task.editor?.savedReferences[anchorKey(task)]?.length;

/** Whether any of these tasks has, or will have, a ranking. */
export function anyRanking(tasks: SpeedRanking[]) {
  return tasks.some(
    (task) => task.status !== 'UNCONFIGURED' || withReferences(task),
  );
}

/**
 * Prepares the speed ranking of every task that brought its references and has none yet (the
 * Runner checks the references on the task's tests, about 20 s a task). Started as soon as the
 * host's lobby waits for its people, so the start itself does not wait for it; asked again
 * later, it either joins the one still running or finds nothing left to do.
 */
export function prepareRankings(lobbyId: number): Promise<RankingsPrepared> {
  const running = runs.get(lobbyId);
  if (running) return running;
  const signal = new AbortController().signal;
  const run = (async () => {
    const tasks = await lobbyApi.speedRankings(lobbyId, signal);
    const any = anyRanking(tasks);
    const missing = tasks.filter(
      (task) => task.status === 'UNCONFIGURED' && withReferences(task),
    );
    let problem: RankingProblem | undefined;
    // One task's references refused do not take the ranking away from the others.
    for (const task of missing) {
      try {
        await lobbyApi.prepareSpeedRanking(
          lobbyId,
          task,
          task.editor!.savedReferences,
          signal,
        );
      } catch (failure) {
        const lasting =
          failure instanceof ApiError &&
          lastingCodes.includes(failure.code ?? '');
        // Told first: what asking again can still mend.
        if (!problem || (problem.lasting && !lasting))
          problem = {
            taskId: task.taskId,
            title: task.title,
            message: lobbyError(failure),
            lasting,
          };
      }
    }
    return { any, problem };
    return { any };
  })();
  runs.set(lobbyId, run);
  // Done (or failed): the next ask looks again, so a retry or new references count.
  const forget = () => {
    if (runs.get(lobbyId) === run) runs.delete(lobbyId);
  };
  run.then(forget, forget);
  return run;
}
