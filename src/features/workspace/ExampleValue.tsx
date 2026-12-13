import { Fragment } from 'react';
import { JavaValue } from './JavaValue';
import { valuePieces } from './documentLayout';

/** One value of an example; it wraps between its items, never inside a number. */
export function ExampleValue({ text }: { text: string }) {
  if (!text) return <span className="task-doc-empty">—</span>;
  const { pieces, rows } = valuePieces(text);
  if (pieces.length < 2) return <JavaValue text={text} breakable />;
  return pieces.map((piece, index) => (
    <Fragment key={index}>
      {index > 0 && (rows ? '\n' : ' ')}
      {rows ? (
        <JavaValue text={piece} breakable />
      ) : (
        <span className="task-doc-whole">
          <JavaValue text={piece} breakable />
        </span>
      )}
    </Fragment>
  ));
}
