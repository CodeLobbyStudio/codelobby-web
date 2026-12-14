import { Fragment } from 'react';

const words =
  /("[^"]*")|\b(public|class|record|var|int|long|for|while|if|else|return|new|import|static|void)\b|\b(\d+)\b|(?<=\bpublic .*)(\w+)(?=\()|(\w+)(?=\()|(\/\/.*)/g;
const kinds = [
  'string',
  'keyword',
  'number',
  'declared',
  'method',
  'comment',
] as const;

/** A line of Java in the editor's colors (short samples only, not a real parser). */
export function CodeLine({ children }: { children: string }) {
  const parts = [];
  let end = 0;
  for (const match of children.matchAll(words)) {
    const kind = kinds[match.slice(1).findIndex((part) => part !== undefined)];
    parts.push(
      <Fragment key={match.index}>
        {children.slice(end, match.index)}
        <span data-token={kind}>{match[0]}</span>
      </Fragment>,
    );
    end = match.index + match[0].length;
  }
  return (
    <span className="home-code-line">
      {parts}
      {children.slice(end) || (end ? '' : ' ')}
    </span>
  );
}

export function Code({ lines }: { lines: readonly string[] }) {
  return (
    <code className="home-code">
      {lines.map((line, index) => (
        <CodeLine key={index}>{line}</CodeLine>
      ))}
    </code>
  );
}
