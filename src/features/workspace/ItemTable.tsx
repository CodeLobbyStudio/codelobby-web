import type { ReactNode, Ref } from 'react';
import './item-table.css';

/**
 * A column of a numbered table: values in the editor font take the width of the longest
 * (code), the rest of the row goes to a text column (wide).
 */
export type TableColumn = {
  key: string;
  header: ReactNode;
  /** Text that takes the rest of the row (a description). */
  wide?: boolean;
  /** A header in the editor font (a parameter's name). */
  codeHeader?: boolean;
};

/**
 * Numbered items as a table, the same in the task creator and for the participant
 * (parameters, examples): a number in a quiet circle, then one cell a column.
 */
export function ItemTable({
  label,
  columns,
  action = false,
  empty = false,
  children,
}: {
  label: string;
  columns: readonly TableColumn[];
  /** A last, narrow column for a button (removing the item). */
  action?: boolean;
  /** No items yet: no header, nothing to read (it stays for items to glide in). */
  empty?: boolean;
  children: ReactNode;
}) {
  const template = [
    'var(--item-number-column, 2.75rem)',
    ...columns.map(({ wide }) =>
      wide
        ? 'minmax(var(--item-wide-min, 8rem), 1fr)'
        : 'minmax(var(--item-code-min, 6.5rem), max-content)',
    ),
    ...(action ? ['min-content'] : []),
  ].join(' ');
  return (
    <div
      className="item-table"
      role={empty ? undefined : 'table'}
      aria-label={empty ? undefined : label}
      data-empty={empty || undefined}
      style={{ gridTemplateColumns: template }}
    >
      {!empty && (
        <div className="item-table-head" role="row">
          <span className="item-table-number" role="columnheader">
            <span className="item-table-hash" aria-hidden="true">
              #
            </span>
            <span className="sr-only">Numer</span>
          </span>
          {columns.map(({ key, header, codeHeader }) => (
            <span
              key={key}
              className={codeHeader ? 'item-table-head-code' : undefined}
              role="columnheader"
            >
              {header}
            </span>
          ))}
          {action && (
            <span role="columnheader">
              <span className="sr-only">Akcje</span>
            </span>
          )}
        </div>
      )}
      {children}
    </div>
  );
}

export type TableCell = {
  key: string;
  content: ReactNode;
  /** A value in the editor font. */
  code?: boolean;
  /** A field to type in: it fills the cell. */
  field?: boolean;
  /** Cells it covers (one note over several columns). */
  span?: number;
  className?: string;
  /** A note shown under the cell on hover (where its value comes from). */
  hint?: string;
};

export function ItemRow({
  name,
  number,
  cells,
  action,
  motionId,
  rowRef,
}: {
  /** What an item is, for screen readers ("Parametr 2"). */
  name: string;
  number: number;
  cells: readonly TableCell[];
  action?: ReactNode;
  motionId?: number;
  rowRef?: Ref<HTMLDivElement>;
}) {
  return (
    <div
      className="item-table-row"
      role="row"
      data-motion-id={motionId}
      ref={rowRef}
    >
      <span className="item-table-number" role="cell">
        <span className="item-table-badge" aria-hidden="true">
          {number}
        </span>
        <span className="sr-only">
          {name} {number}
        </span>
      </span>
      {cells.map(({ key, content, code, field, span, className, hint }) => (
        <span
          key={key}
          className={[
            code && 'item-table-code',
            field && 'item-table-field',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          role="cell"
          aria-colspan={span && span > 1 ? span : undefined}
          style={span && span > 1 ? { gridColumn: `span ${span}` } : undefined}
          data-hint={hint}
        >
          {content}
        </span>
      ))}
      {action && (
        <span className="item-table-action" role="cell">
          {action}
        </span>
      )}
    </div>
  );
}

/** Types in the tables are coloured like the method's signature. */
export { TypeText } from './MethodSignature';
