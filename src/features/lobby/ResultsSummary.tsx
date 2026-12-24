import { avatarTones } from '../../shared/avatar';
import { Avatar } from '../../shared/components/Avatar';
import { Icon } from '../../shared/components/Icon';
import { TransitionLink } from '../../shared/components/TransitionLink';
import { reviewMorph } from '../../app/pages/profile/taskMorph';
import {
  resultsCsv,
  resultsFileName,
  type SummaryCell,
  type SummaryRow,
} from './resultsCsv';
import type { ResultLink } from './resultsModel';

const marks: Record<SummaryCell['tone'], string> = {
  passed: 'check',
  failed: 'close',
  pending: 'clock',
  none: 'minus',
};

/** Saves the table as a file, with a link made and clicked for the moment. */
function download(lobby: string, titles: string[], rows: SummaryRow[]) {
  const url = URL.createObjectURL(
    new Blob([resultsCsv(titles, rows)], { type: 'text/csv;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = resultsFileName(lobby);
  link.click();
  // Not at once: some browsers start reading it a moment later.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * The host's whole session in one table: who passed what, one line per person, by surname. The tasks
 * below tell it task by task; for marks it is the person that counts, and the same goes to a
 * spreadsheet with „Pobierz tabelę”.
 */
export function ResultsSummary({
  lobby,
  titles,
  rows,
  linkOf,
}: {
  lobby: string;
  titles: string[];
  rows: SummaryRow[];
  /** Where a cell leads: the solution of this person to this task. */
  linkOf: (row: SummaryRow, task: number) => ResultLink | undefined;
}) {
  const numbered = rows.some(({ studentNumber }) => studentNumber);
  return (
    <section className="outcome-part outcome-summary" aria-label="Zestawienie">
      <header className="outcome-summary-head">
        <div className="outcome-part-head">
          <h3>Zestawienie</h3>
          <p>Kto co zaliczył. Kliknij wynik, żeby otworzyć kod.</p>
        </div>
        <button
          type="button"
          className="outcome-again"
          onClick={() => download(lobby, titles, rows)}
        >
          <Icon name="download" /> Pobierz tabelę (CSV)
        </button>
      </header>
      <div
        className="lobby-progress-scroll"
        role="region"
        aria-label="Zestawienie wyników"
        tabIndex={0}
      >
        <table className="lobby-progress-table lobby-people-table">
          <thead>
            <tr>
              <th scope="col">Uczestnik</th>
              {numbered && (
                <th scope="col" className="lobby-progress-index">
                  Numer indeksu
                </th>
              )}
              {titles.map((title, index) => (
                <th
                  key={index}
                  scope="col"
                  title={title}
                  className="outcome-summary-task"
                >
                  Zadanie {index + 1}
                </th>
              ))}
              <th scope="col" className="outcome-summary-total">
                Zaliczone
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, person) => (
              <tr key={row.userId}>
                <th scope="row">
                  <span className="lobby-person">
                    <Avatar
                      className="lobby-avatar"
                      name={row.name}
                      tone={avatarTones[person % avatarTones.length]}
                    />
                    <span className="lobby-person-name">
                      {row.name}
                      {row.studentNumber && (
                        <span className="lobby-progress-identifier lobby-progress-number">
                          Nr&nbsp;{row.studentNumber}
                        </span>
                      )}
                    </span>
                  </span>
                </th>
                {numbered && (
                  <td className="lobby-progress-index">
                    {row.studentNumber ?? '—'}
                  </td>
                )}
                {row.cells.map((cell, task) => (
                  <td key={task} className="outcome-summary-task">
                    <Cell
                      cell={cell}
                      link={linkOf(row, task)}
                      label={`${row.name}, zadanie ${task + 1}: ${cell.verdict}`}
                    />
                  </td>
                ))}
                <td className="outcome-summary-total">
                  {row.passed} z {titles.length}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** A mark for how it went and the tests passed; the words are read out and shown on hover. */
function Cell({
  cell,
  link,
  label,
}: {
  cell: SummaryCell;
  link?: ResultLink;
  label: string;
}) {
  const content = (
    <>
      <span className="outcome-summary-mark" data-mark={cell.tone}>
        <Icon name={marks[cell.tone]} />
      </span>
      {cell.tests && (
        <span aria-hidden="true">
          {cell.tests.passed}/{cell.tests.total}
        </span>
      )}
    </>
  );
  return link ? (
    <TransitionLink
      className="outcome-summary-cell"
      to={link.to}
      state={link.state}
      ahead={link.ahead}
      transition={reviewMorph}
      title={cell.verdict}
      aria-label={`${label}. Otwórz kod`}
    >
      {content}
    </TransitionLink>
  ) : (
    <span className="outcome-summary-cell" title={cell.verdict}>
      {content}
      <span className="sr-only">{cell.verdict}</span>
    </span>
  );
}
