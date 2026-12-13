import { memo } from 'react';
import type { CSSProperties } from 'react';
import { readMethodSignature } from './formatTaskDescription';
import { ExampleValue } from './ExampleValue';
import { MethodSignature } from './MethodSignature';
import {
  exampleLines,
  readDocument,
  readTextBlocks,
  splitCode,
  widestExample,
} from './documentLayout';
import { withBold } from './withBold';
import './task-description.css';

type Names = readonly string[];

/** Text in the document: code without a frame, so the words around it read on. */
function words(content: string, names: Names) {
  return withBold(content, (part) =>
    splitCode(part, names).map((piece, index) =>
      index % 2 ? <code key={index}>{piece}</code> : piece,
    ),
  );
}

/** The author's paragraphs and lists. */
function DocumentText({ text, names }: { text: string; names: Names }) {
  return readTextBlocks(text).map((block, index) =>
    block.kind === 'code' ? (
      <pre className="task-doc-code" key={index}>
        {block.text}
      </pre>
    ) : block.kind === 'list' ? (
      <ul className="task-doc-list" key={index}>
        {block.items.map((item, at) => (
          <li key={at}>{words(item, names)}</li>
        ))}
      </ul>
    ) : (
      <p key={index}>{words(block.text, names)}</p>
    ),
  );
}

/** Numbers for the stylesheet, which counts them in characters. */
function sizes(values: Record<string, number | string>) {
  return values as CSSProperties;
}

/**
 * An example: a line for each parameter, then the result under a thin line. The values stand one
 * under another; where they have too little room for that, each goes under its name instead.
 */
function Example({
  input,
  output,
  names,
}: {
  input: string;
  output: string;
  names: Names;
}) {
  const { hang, lines, longest } = exampleLines(input, names);
  return (
    <dl
      className="task-doc-example"
      style={sizes({
        '--task-doc-names': hang,
        '--task-doc-need': Math.min(longest, hang + 24),
      })}
    >
      <div>
        <dt>Wejście</dt>
        <dd>
          {lines.map(({ name, pad, value, together }, index) => (
            <pre className={name && 'task-doc-line'} key={index}>
              {name && (
                <>
                  <span
                    className="task-doc-name"
                    style={sizes({ '--task-doc-pad': pad })}
                  >
                    {name}
                  </span>
                  <span className="task-doc-equals">{' = '}</span>
                </>
              )}
              <span
                className="task-doc-value"
                data-together={together || undefined}
              >
                <ExampleValue text={value} />
              </span>
            </pre>
          ))}
        </dd>
      </div>
      <div>
        <dt>Wynik</dt>
        <dd>
          <pre>
            <ExampleValue text={output} />
          </pre>
        </dd>
      </div>
    </dl>
  );
}

/** Names longer than this leave too little room beside them in a panel of the usual width. */
const longName = 16;

/**
 * The task as a document, the way coding sites lay a problem out (LeetCode, HackerRank): first
 * what to do and the rules as a list (no heading: the title is above it), then the method as one
 * line of code with what each parameter and the result mean beside their names, each example with
 * a line for each parameter, and the constraints as a list. Headings only for the parts, which a
 * reader scans for; no tables and no frames inside frames.
 */
export const TaskDocument = memo(function TaskDocument({
  description,
}: {
  description: string;
}) {
  const {
    overview,
    sections,
    method,
    parameters,
    notes,
    returns,
    names,
    examples,
    constraints,
  } = readDocument(description);
  const widest = widestExample({ examples, names });
  const signature = readMethodSignature(method);
  // The types are in the signature: a name nobody described has nothing more to say.
  const terms = parameters.filter(
    ({ description: about }) => about || !signature,
  );
  const shown = new Set(['Metoda', 'Parametry', 'Zwraca']);
  if (examples.length) shown.add('Przykłady');
  if (constraints.length) shown.add('Ograniczenia');
  return (
    <div
      className="task-doc"
      style={sizes({ '--task-doc-widest': `${widest}rem` })}
    >
      {overview && (
        <div className="task-doc-section task-doc-overview">
          <DocumentText text={overview} names={names} />
        </div>
      )}
      {(method || terms.length > 0 || notes || returns) && (
        <section className="task-doc-section">
          <h3>Metoda do uzupełnienia</h3>
          {method && (
            <pre className="task-doc-code">
              {signature ? (
                <MethodSignature
                  returnType={signature.returnType}
                  name={signature.name}
                  parameters={signature.parameters}
                  wrapsBetween
                />
              ) : (
                method.replace(/`/g, '')
              )}
            </pre>
          )}
          {(terms.length > 0 || returns) && (
            <dl
              className="task-doc-terms"
              data-long={
                names.some((name) => name.length > longName) || undefined
              }
            >
              {terms.map(({ name, description: about }, index) => (
                <div key={index}>
                  <dt>
                    <code>{name}</code>
                  </dt>
                  <dd>{words(about, names)}</dd>
                </div>
              ))}
              {returns && (
                <div>
                  <dt>Wynik</dt>
                  <dd>{words(returns, names)}</dd>
                </div>
              )}
            </dl>
          )}
          {notes && <DocumentText text={notes} names={names} />}
        </section>
      )}
      {examples.map(({ input, output, why }, index) => (
        <section className="task-doc-section" key={index}>
          <h3>Przykład {index + 1}</h3>
          <Example input={input} output={output} names={names} />
          {why && <DocumentText text={why} names={names} />}
        </section>
      ))}
      {constraints.length > 0 && (
        <section className="task-doc-section">
          <h3>Ograniczenia</h3>
          <ul className="task-doc-list">
            {constraints.map((constraint, index) => (
              <li key={index}>{words(constraint, names)}</li>
            ))}
          </ul>
        </section>
      )}
      {sections
        .filter(({ title }) => !shown.has(title))
        .map(({ title, content }, index) => (
          <section className="task-doc-section" key={title + index}>
            <h3>{title}</h3>
            <DocumentText text={content} names={names} />
          </section>
        ))}
    </div>
  );
});
