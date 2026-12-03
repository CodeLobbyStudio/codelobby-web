import type { TableColumn } from './ItemTable';

/**
 * The example table's columns: an input for each parameter (named like it in the code, or
 * one "Wejście" while there are none), then the result and an optional explanation.
 */
export function exampleColumns(names: readonly string[]): TableColumn[] {
  return [
    ...(names.length
      ? names.map((name, at) => ({
          key: 'input-' + at,
          header: name || 'parametr ' + (at + 1),
          codeHeader: !!name,
        }))
      : [{ key: 'input-0', header: 'Wejście' }]),
    { key: 'output', header: 'Wynik' },
    { key: 'explanation', header: 'Wyjaśnienie', wide: true },
  ];
}

/** The parameter table's columns: name and type from the code, and what it means. */
export const parameterColumns: readonly TableColumn[] = [
  { key: 'name', header: 'Nazwa' },
  { key: 'type', header: 'Typ' },
  { key: 'description', header: 'Opis', wide: true },
];
