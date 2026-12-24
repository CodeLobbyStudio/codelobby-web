/** One participant in the results of a session: a cell for each task, in the tasks' order. */
export type SummaryRow = {
  userId: number;
  name: string;
  studentNumber?: string;
  cells: SummaryCell[];
  /** How many tasks were passed. */
  passed: number;
};

export type SummaryCell = {
  /** The verdict in words: "Zaliczone", "Błędna odpowiedź", "Nie otwarto zadania"… */
  verdict: string;
  tone: 'passed' | 'failed' | 'pending' | 'none';
  tests?: { passed: number; total: number };
  /** The place in the task's speed ranking. */
  place?: number;
};

/**
 * One value of the file. Names come from people: a text a spreadsheet would run as a formula
 * ("=1+1", "@SUM(…)") gets an apostrophe before it, so it stays a text.
 */
function field(value: string | number | undefined) {
  if (value === undefined) return '';
  if (typeof value === 'number') return String(value);
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[";\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/**
 * The summary as a file for a spreadsheet. Semicolons, as a Polish Excel expects; numbers of tests in
 * columns of their own, as "6/6" would open as the sixth of June; a mark at the start says it is
 * UTF-8, or Polish letters would come out wrong.
 */
export function resultsCsv(titles: string[], rows: SummaryRow[]) {
  const ranked = titles.map((_, index) =>
    rows.some(({ cells }) => cells[index]?.place !== undefined),
  );
  const header = [
    'Uczestnik',
    'Numer indeksu',
    'Zaliczone zadania',
    'Wszystkie zadania',
    ...titles.flatMap((title, index) => [
      `${index + 1}. ${title}`,
      `${index + 1}. zaliczone testy`,
      `${index + 1}. wszystkie testy`,
      ...(ranked[index] ? [`${index + 1}. miejsce w rankingu`] : []),
    ]),
  ];
  const lines = rows.map(({ name, studentNumber, passed, cells }) => [
    name,
    studentNumber,
    passed,
    titles.length,
    ...cells.flatMap((cell, index) => [
      cell.verdict,
      cell.tests?.passed,
      cell.tests?.total,
      ...(ranked[index] ? [cell.place] : []),
    ]),
  ]);
  return `\ufeff${[header, ...lines].map((line) => line.map(field).join(';')).join('\r\n')}\r\n`;
}

/** "Wyniki – Struktury danych, zajęcia 7.csv": without what a file name may not hold. */
export function resultsFileName(lobby: string) {
  const name = lobby
    .replace(/[\\/:*?"<>|\p{Cc}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/, '')
    .slice(0, 80);
  return `Wyniki${name ? ` – ${name}` : ''}.csv`;
}
