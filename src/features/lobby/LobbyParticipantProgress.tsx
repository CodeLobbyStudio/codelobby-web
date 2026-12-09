import { avatarTones } from '../../shared/avatar';
import { Avatar } from '../../shared/components/Avatar';
import type { Lobby, LobbyTaskProgress } from './lobbyApi';
import { RowCode } from './RowCode';

const statusLabels: Record<LobbyTaskProgress, string> = {
  NOT_OPENED: 'Nie otwarto',
  OPENED: 'W trakcie',
  SUBMITTED: 'Oddane',
};

export function LobbyParticipantProgress({ lobby }: { lobby: Lobby }) {
  const participants = lobby.members.filter(
    ({ role }) => role === 'PARTICIPANT',
  );
  const seats = lobby.maxParticipants - 1;
  // Before the start nobody can open a task yet: only who joined matters.
  const showProgress = lobby.status !== 'WAITING' && lobby.tasks.length > 0;
  const progress = new Map(
    lobby.participantProgress?.map((item) => [item.userId, item]),
  );

  return (
    <section
      id="uczestnicy-lobby"
      className="lobby-card lobby-participants"
      aria-labelledby="lobby-participants-heading"
    >
      <header className="lobby-card-header lobby-card-header--row">
        <div>
          <h2 id="lobby-participants-heading">Uczestnicy</h2>
          <p>
            {showProgress
              ? `Kto otworzył i oddał każde zadanie.${participants.length < seats ? ' Spóźnieni dołączą kodem.' : ''}`
              : 'Osoby, które dołączyły kodem. Prowadzący zobaczy ich imię, nazwisko i numer indeksu.'}
          </p>
        </div>
        <div className="lobby-late">
          <span className="lobby-count-chip">
            {participants.length} z {seats} {seats === 1 ? 'miejsca' : 'miejsc'}
          </span>
          {/* Whoever is late comes in with the same code: at hand here, as on „Moje lobby”. */}
          {participants.length < seats && (
            <span className="lobby-index">
              <RowCode code={lobby.joinCode} />
            </span>
          )}
        </div>
      </header>
      {!participants.length ? (
        <p className="lobby-card-body lobby-empty">
          Jeszcze nikt nie dołączył. Kod działa do końca sesji.
        </p>
      ) : (
        <div className="lobby-card-body">
          <div
            className="lobby-progress-scroll"
            role="region"
            aria-label="Postęp uczestników"
            tabIndex={0}
          >
            <table className="lobby-progress-table lobby-people-table">
              <thead>
                <tr>
                  <th scope="col">Uczestnik</th>
                  <th scope="col" className="lobby-progress-index">
                    Numer indeksu
                  </th>
                  {showProgress &&
                    lobby.tasks.map(({ taskId, title, position }) => (
                      <th
                        key={taskId}
                        scope="col"
                        title={title}
                        className="lobby-progress-task"
                      >
                        Zadanie {position + 1}
                      </th>
                    ))}
                </tr>
              </thead>
              <tbody>
                {participants.map(({ userId, displayName }, index) => {
                  const participant = progress.get(userId);
                  const name = displayName ?? `Uczestnik #${userId}`;
                  return (
                    <tr key={userId}>
                      <th scope="row">
                        <span className="lobby-person">
                          <Avatar
                            className="lobby-avatar"
                            name={displayName}
                            tone={avatarTones[index % avatarTones.length]}
                          />
                          <span className="lobby-person-name">
                            {name}
                            {participant?.emailId && (
                              <span
                                className="lobby-progress-identifier"
                                data-instead={
                                  participant.studentNumber ? '' : undefined
                                }
                              >
                                {participant.emailId}
                              </span>
                            )}
                            {/* On a phone here, in place of its own column (lobby-room.css). */}
                            {participant?.studentNumber && (
                              <span className="lobby-progress-identifier lobby-progress-number">
                                Nr&nbsp;{participant.studentNumber}
                              </span>
                            )}
                          </span>
                        </span>
                      </th>
                      <td className="lobby-progress-index">
                        {participant?.studentNumber ?? '—'}
                      </td>
                      {showProgress &&
                        lobby.tasks.map(({ taskId }) => (
                          <td key={taskId} className="lobby-progress-task">
                            <ProgressChip
                              status={
                                participant?.tasks[taskId] ?? 'NOT_OPENED'
                              }
                            />
                          </td>
                        ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

/** What a participant did with one task, in a word, in the colours of the bar above the table. */
function ProgressChip({ status }: { status: LobbyTaskProgress }) {
  return (
    <span className="lobby-progress-chip" data-status={status}>
      <span className="lobby-progress-mark" aria-hidden="true" />
      {statusLabels[status]}
    </span>
  );
}
