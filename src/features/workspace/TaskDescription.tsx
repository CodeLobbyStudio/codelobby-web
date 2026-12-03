import type { ReactNode } from 'react';
import {
  readMethodSignature,
  readTaskConstraints,
  readTaskDescription,
  readTaskExamples,
  readTaskParameters,
  readTaskReturn,
} from './formatTaskDescription';
import { JavaValue } from './JavaValue';
import { MethodSignature } from './MethodSignature';
import { TaskDocument } from './TaskDocument';
import { ItemRow, ItemTable, TypeText } from './ItemTable';
import { exampleColumns, parameterColumns } from './itemColumns';
import { splitExampleInput } from './formatTaskDescription';
import { withBold } from './withBold';
import './task-description.css';

/** Code between backticks, as the author marks it. */
function codeSpans(content: string) {
  return content
    .split(/([`][^`\r\n]+[`])/g)
    .map((part, index) =>
      index % 2 ? <code key={index}>{part.slice(1, -1)}</code> : part,
    );
}

const prose = (content: string) => withBold(content, codeSpans);

type Row = { label: string; value: string; code: boolean };

/**
 * A frame of rows like in the task creator: a quiet label on the left and
 * the value on the right. Code values are shown in the editor font.
 */
function Fields({
  rows,
  render,
}: {
  rows: Row[];
  /** A value drawn its own way (undefined: the usual way). */
  render?: (row: Row) => ReactNode;
}) {
  return (
    <dl className="task-description-fields">
      {rows.map((row) => (
        <div className="task-description-field" key={row.label}>
          <dt>{row.label}</dt>
          <dd>
            {render?.(row) ??
              (row.code ? <pre>{row.value}</pre> : <p>{prose(row.value)}</p>)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Each section's heading as the participant reads it (about the method). */
const headings: Record<string, string> = {
  Metoda: 'Metoda do uzupełnienia',
  Parametry: 'Parametry metody',
  Zwraca: 'Metoda zwraca',
};

function SectionHeading({ title }: { title: string }) {
  return <h3>{headings[title] ?? title}</h3>;
}

/** The parameters as a table: number, name, type and what each means. */
function ParameterItems({ content }: { content: string }) {
  const { parameters } = readTaskParameters(content);
  return (
    <ItemTable label="Parametry" columns={parameterColumns}>
      {parameters.map(({ name, type, description }, index) => (
        <ItemRow
          key={index}
          name="Parametr"
          number={index + 1}
          cells={[
            { key: 'name', content: name, code: true },
            { key: 'type', content: <TypeText type={type} />, code: true },
            { key: 'description', content: textOrDash(description) },
          ]}
        />
      ))}
    </ItemTable>
  );
}

/** Text in a table cell, or a quiet dash when there is none. */
function textOrDash(text: string) {
  return text ? (
    <p>{prose(text)}</p>
  ) : (
    <span className="task-description-empty">—</span>
  );
}

/**
 * The examples as a table, like in the task creator: an input for each parameter of the
 * method, the result and the explanation.
 */
function ExampleItems({
  content,
  parameterNames,
}: {
  content: string;
  parameterNames: readonly string[];
}) {
  const examples = readTaskExamples(content);
  const names = [...parameterNames];
  return (
    <ItemTable label="Przykłady" columns={exampleColumns(names)}>
      {examples.map((fields, index) => {
        const field = (label: string) =>
          fields.find((item) => item.label === label)?.value ?? '';
        const input = field('Wejście');
        const inputs = names.length ? splitExampleInput(input, names) : [input];
        const code = (value: string) =>
          value ? (
            <JavaValue text={value} />
          ) : (
            <span className="task-description-empty">—</span>
          );
        return (
          <ItemRow
            key={index}
            name="Przykład"
            number={index + 1}
            cells={[
              ...inputs.map((value, at) => ({
                key: 'input-' + at,
                content: code(value),
                code: true,
              })),
              { key: 'output', content: code(field('Wynik')), code: true },
              {
                key: 'explanation',
                content: textOrDash(field('Wyjaśnienie')),
              },
            ]}
          />
        );
      })}
    </ItemTable>
  );
}

/** What comes back: no name, only its type and what it means. */
function ReturnFields({ title, content }: { title: string; content: string }) {
  const { type, description } =
    title === 'Zwraca'
      ? readTaskReturn(content)
      : { type: '', description: content };
  return (
    <Fields
      rows={[
        { label: 'Typ', value: type, code: true },
        { label: 'Opis', value: description, code: false },
      ].filter(({ value }) => value)}
      render={({ label, value }) =>
        label === 'Typ' ? (
          <pre>
            <TypeText type={value} />
          </pre>
        ) : undefined
      }
    />
  );
}

/**
 * The method as one card, like the Metoda card in the task creator: its signature, then
 * under a bar its parameters, then under a bar what it returns.
 */
function MethodCard({
  method,
  parameters,
  returns,
}: {
  method: string;
  parameters?: string;
  returns?: string;
}) {
  const signature = readMethodSignature(method);
  const { parameters: items, rest } = readTaskParameters(parameters ?? '');
  return (
    <div className="task-description-method">
      <Fields
        rows={[{ label: 'Sygnatura', value: method, code: true }]}
        render={() =>
          signature ? (
            <pre className="task-description-signature">
              <MethodSignature
                returnType={signature.returnType}
                name={signature.name}
                parameters={signature.parameters}
              />
            </pre>
          ) : undefined
        }
      />
      {parameters && (
        <section className="task-description-group" data-topic="Parametry">
          <h4 className="task-description-group-bar">Parametry</h4>
          {items.length ? <ParameterItems content={parameters} /> : null}
          {(items.length ? rest : parameters) && (
            <p className="task-description-group-note">
              {prose(items.length ? rest : parameters)}
            </p>
          )}
        </section>
      )}
      {returns && (
        <section className="task-description-group" data-topic="Zwraca">
          <h4 className="task-description-group-bar">Zwraca</h4>
          <ReturnFields title="Zwraca" content={returns} />
        </section>
      )}
    </div>
  );
}

function DescriptionContent({
  title,
  content,
  parameterNames,
}: {
  title: string;
  content: string;
  /** The method's parameters, for an input column each in the examples. */
  parameterNames: readonly string[];
}) {
  if (title === 'Przykłady') {
    if (!readTaskExamples(content).length) return <pre>{content}</pre>;
    return (
      <div className="task-description-frame task-description-examples">
        <ExampleItems content={content} parameterNames={parameterNames} />
      </div>
    );
  }
  if (title === 'Parametry') {
    const { parameters, rest } = readTaskParameters(content);
    if (parameters.length) {
      // General notes (older tasks) follow the numbered parameters.
      return (
        <div className="task-description-parameters-block">
          <div className="task-description-frame">
            <ParameterItems content={content} />
          </div>
          {rest && <p>{prose(rest)}</p>}
        </div>
      );
    }
  }
  if (title === 'Zwraca' || title === 'Wynik') {
    return <ReturnFields title={title} content={content} />;
  }
  if (title === 'Ograniczenia') {
    const constraints = readTaskConstraints(content);
    if (constraints.length) {
      return (
        <ul className="task-description-constraints">
          {constraints.map((constraint, index) => (
            <li key={index}>{prose(constraint)}</li>
          ))}
        </ul>
      );
    }
  }
  return <p>{prose(content)}</p>;
}

export function TaskDescription({
  description,
  variant = 'cards',
}: {
  description: string;
  /** cards: as in the editor (frames and tables); document: as a coding site's problem page. */
  variant?: 'cards' | 'document';
}) {
  if (variant === 'document') return <TaskDocument description={description} />;
  return <CardsDescription description={description} />;
}

function CardsDescription({ description }: { description: string }) {
  const { overview, sections } = readTaskDescription(description);
  const content = (title: string) =>
    sections.find((section) => section.title === title)?.content;
  // With a method, its parameters and what it returns are inside its card.
  const method = content('Metoda');
  const inMethod = new Set(method ? ['Parametry', 'Zwraca'] : []);
  const parameterNames = readTaskParameters(
    content('Parametry') ?? '',
  ).parameters.map(({ name }) => name);
  return (
    <div className="task-description">
      {overview && (
        <section className="task-description-section" data-topic="Opis">
          <SectionHeading title="Opis" />
          <p>{prose(overview)}</p>
        </section>
      )}
      {sections.map(({ title, content: text }, index) =>
        inMethod.has(title) ? null : (
          <section
            className="task-description-section"
            data-topic={title}
            key={title + index}
          >
            <SectionHeading title={title} />
            {title === 'Metoda' ? (
              <MethodCard
                method={text}
                parameters={content('Parametry')}
                returns={content('Zwraca')}
              />
            ) : (
              <DescriptionContent
                title={title}
                content={text}
                parameterNames={parameterNames}
              />
            )}
          </section>
        ),
      )}
    </div>
  );
}
