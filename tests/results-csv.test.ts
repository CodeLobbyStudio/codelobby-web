import { expect, it } from 'vitest';
import {
  resultsCsv,
  resultsFileName,
  type SummaryRow,
} from '../src/features/lobby/resultsCsv';

const row = (more: Partial<SummaryRow>): SummaryRow => ({
  userId: 2,
  name: 'Zażółć Gęślą',
  passed: 1,
  cells: [
    { verdict: 'Zaliczone', tone: 'passed', tests: { passed: 6, total: 6 } },
    { verdict: 'Nie otwarto zadania', tone: 'none' },
  ],
  ...more,
});

it('writes the results so that a Polish spreadsheet opens them as they are', () => {
  const lines = resultsCsv(
    ['Suma', 'Średnia; z "cudzysłowem"'],
    [row({ studentNumber: '123457' })],
  ).split('\r\n');
  // The mark of UTF-8, semicolons, and tests as numbers in two columns ("6/6" would become a date).
  expect(lines[0]).toBe(
    '\ufeffUczestnik;Numer indeksu;Zaliczone zadania;Wszystkie zadania;1. Suma;1. zaliczone testy;1. wszystkie testy;"2. Średnia; z ""cudzysłowem""";2. zaliczone testy;2. wszystkie testy',
  );
  expect(lines[1]).toBe(
    'Zażółć Gęślą;123457;1;2;Zaliczone;6;6;Nie otwarto zadania;;',
  );
});

it('adds the places only where there is a ranking', () => {
  const [header, line] = resultsCsv(
    ['Suma', 'Potęga'],
    [
      row({
        cells: [
          { verdict: 'Zaliczone', tone: 'passed', place: 2 },
          { verdict: 'Błąd kompilacji', tone: 'failed' },
        ],
      }),
    ],
  ).split('\r\n');
  expect(header).toContain('1. miejsce w rankingu');
  expect(header).not.toContain('2. miejsce w rankingu');
  expect(line).toBe('Zażółć Gęślą;;1;2;Zaliczone;;;2;Błąd kompilacji;;');
});

it('keeps a name that looks like a formula a text', () => {
  const [, line] = resultsCsv(
    ['Suma'],
    [row({ name: '=HYPERLINK("x")' })],
  ).split('\r\n');
  expect(line).toMatch(/^"'=HYPERLINK\(""x""\)";/);
});

it('names the file after the session, without what a file name may not hold', () => {
  expect(resultsFileName('Struktury danych: zajęcia 7/8?')).toBe(
    'Wyniki – Struktury danych zajęcia 7 8.csv',
  );
  expect(resultsFileName('...')).toBe('Wyniki.csv');
});
