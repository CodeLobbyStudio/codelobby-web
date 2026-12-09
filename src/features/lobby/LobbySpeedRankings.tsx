import { useCallback, useState } from 'react';
import { Alert } from '../../shared/components/Alert';
import { Button } from '../../shared/components/Button';
import {
  lobbyApi,
  type SpeedRanking,
  type SpeedRankingState,
} from './lobbyApi';
import { useLobbyAction, useLobbyResource } from './useLobbyRequest';

const quantity = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2 });
const rankingStatus: Record<SpeedRankingState, string> = {
  UNCONFIGURED: 'Dodaj rozwiązanie wzorcowe, aby przygotować ranking.',
  PREPARED: 'Testy zostały zapisane. Pomiar rozpocznie się po sesji.',
  WAITING_FOR_GRADES: 'Trwa ocenianie zgłoszeń.',
  GRADING_BLOCKED: 'Ranking czeka na ponowienie przerwanej oceny.',
  QUEUED: 'Ranking czeka na dostępnego Runnera.',
  RUNNING: 'Runner mierzy czasy zaakceptowanych rozwiązań.',
  READY: 'Pomiar zakończony.',
  UNAVAILABLE: 'Nie udało się potwierdzić rankingu.',
};

const unavailable: Record<string, string> = {
  NO_ACCEPTED_SOLUTIONS: 'Brak zaakceptowanych rozwiązań w tym zadaniu.',
  REFERENCE_UNSTABLE: 'Czas rozwiązania wzorcowego za mocno się wahał.',
  REFERENCE_FAILED: 'Rozwiązanie wzorcowe nie ukończyło wszystkich pomiarów.',
  SOLUTION_RECHECK_FAILED:
    'Co najmniej jedno zgłoszenie nie ukończyło pomiaru poprawnie.',
};

export function LobbySpeedRankings({
  lobbyId,
  preparing,
  onPrepare,
}: {
  lobbyId: number;
  preparing: boolean;
  onPrepare: (busy: boolean) => void;
}) {
  const read = useCallback(
    (signal: AbortSignal) => lobbyApi.speedRankings(lobbyId, signal),
    [lobbyId],
  );
  const { data, refresh, error } = useLobbyResource(
    read,
    preparing ? undefined : 5000,
  );
  const [busy, setBusy] = useState(false);
  const action = useLobbyAction();
  async function prepare(
    task: SpeedRanking,
    files: { path: string; content: string }[],
  ) {
    setBusy(true);
    onPrepare(true);
    try {
      const result = await action.submit((signal) =>
        lobbyApi.prepareSpeedRanking(lobbyId, task, files, signal),
      );
      if (result) refresh();
      return result !== undefined;
    } finally {
      onPrepare(false);
      setBusy(false);
    }
  }
  if (!data?.length) return null;

  return (
    <section
      className="lobby-panel speed-ranking"
      aria-label="Pilotaż rankingu czasu"
    >
      <h2>Ranking czasu · pilotaż</h2>
      {error && <Alert title={error} variant="error" announce />}
      {action.error && <Alert title={action.error} variant="error" announce />}
      {preparing && (
        <p>Wgraj poprawne rozwiązanie wzorcowe przed rozpoczęciem sesji.</p>
      )}
      {data.map((task) => (
        <article className="speed-ranking-task" key={task.taskId}>
          <h3>{task.title}</h3>
          {task.status === 'READY' ? (
            <RankingTable task={task} />
          ) : (
            <p role="status">
              {(task.reason && unavailable[task.reason]) ||
                rankingStatus[task.status]}
            </p>
          )}
          {preparing && task.editableFiles.length > 0 && (
            <ReferenceFiles task={task} prepare={prepare} busy={busy} />
          )}
        </article>
      ))}
    </section>
  );
}

function ReferenceFiles({
  task,
  prepare,
  busy,
}: {
  task: SpeedRanking;
  prepare: (
    task: SpeedRanking,
    files: { path: string; content: string }[],
  ) => Promise<boolean>;
  busy: boolean;
}) {
  const [files, setFiles] = useState<Partial<Record<string, File>>>({});
  const [fileError, setFileError] = useState('');
  const [reading, setReading] = useState(false);
  const complete = task.editableFiles.every((path) => files[path]);

  async function submit() {
    if (busy || reading || !complete) return;
    const selected = task.editableFiles.map((path) => ({
      path,
      file: files[path]!,
    }));
    if (
      selected.some(({ file }) => file.size > 256 * 1024) ||
      selected.reduce((total, { file }) => total + file.size, 0) >
        2 * 1024 * 1024
    ) {
      setFileError('Limit to 256 KiB na plik i 2 MiB na projekt.');
      return;
    }
    setFileError('');
    setReading(true);
    try {
      const contents = await Promise.all(
        selected.map(async ({ path, file }) => ({
          path,
          content: new TextDecoder('utf-8', { fatal: true }).decode(
            await file.arrayBuffer(),
          ),
        })),
      );
      if (await prepare(task, contents)) setFiles({});
    } catch {
      setFileError('Zapisz pliki w kodowaniu UTF-8 i wczytaj je ponownie.');
    } finally {
      setReading(false);
    }
  }

  if (task.status === 'PREPARED') {
    return (
      <details>
        <summary>Zmień rozwiązanie wzorcowe</summary>
        {form()}
      </details>
    );
  }
  return form();

  function form() {
    return (
      <form
        className="speed-ranking-reference"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        {fileError && <Alert title={fileError} variant="error" announce />}
        {task.editableFiles.map((path) => (
          <label className="lobby-field" key={path}>
            <code>{path}</code>
            <input
              type="file"
              accept=".java"
              disabled={busy || reading}
              onChange={(event) => {
                const file = event.target.files?.[0];
                setFiles((previous) => ({ ...previous, [path]: file }));
              }}
            />
          </label>
        ))}
        <Button
          type="submit"
          disabled={!complete || busy}
          loading={reading}
          loadingLabel="Sprawdzanie wzorca…"
        >
          Zapisz testy do rankingu
        </Button>
      </form>
    );
  }
}

function RankingTable({ task }: { task: SpeedRanking }) {
  const max = Math.max(1, ...task.entries.map((row) => row.upper));
  return (
    <>
      <p>
        {task.rounds} rund · {task.discardedRounds} powtórzonych. Zakres miejsca
        oznacza nierozstrzygnięte porównanie.
      </p>
      <div
        className="lobby-progress-scroll"
        tabIndex={0}
        role="region"
        aria-label={`Ranking · ${task.title}`}
      >
        <table className="lobby-progress-table">
          <thead>
            <tr>
              <th scope="col">Miejsce</th>
              <th scope="col">Uczestnik</th>
              <th scope="col">CPU</th>
              <th scope="col">Względem wzorca</th>
            </tr>
          </thead>
          <tbody>
            {task.entries.map((row) => (
              <tr key={row.userId}>
                <th scope="row">
                  {row.bestRank === row.worstRank
                    ? row.bestRank
                    : `${row.bestRank}–${row.worstRank}`}
                </th>
                <td>#{row.userId}</td>
                <td>{quantity.format(row.cpuMs)} ms</td>
                <td>
                  <div className="speed-ranking-ratio">
                    <span>
                      {quantity.format(row.relativeTime)}× (
                      {quantity.format(row.lower)}–{quantity.format(row.upper)}
                      ×)
                    </span>
                    <span className="speed-ranking-track" aria-hidden="true">
                      <span
                        style={{ width: `${(100 * row.relativeTime) / max}%` }}
                      />
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
