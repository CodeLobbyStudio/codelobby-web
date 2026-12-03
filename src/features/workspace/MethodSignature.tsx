import { Fragment } from 'react';
import './method-signature.css';

type Parameter = { type: string; name: string };

/** Java's primitive types and void, as whole words. */
const primitive = /\b(boolean|byte|char|double|float|int|long|short|void)\b/;

/**
 * A type as the editor (IntelliJ) colours it: only the primitive types and void
 * as keywords; brackets, generics and class names in the plain text colour
 * (`int[]`: just `int`). One inline box, so a flex row around it keeps the
 * type in one piece (no gap between `int` and `[]`).
 */
export function TypeText({ type }: { type: string }) {
  // Split with a group: odd parts are the keywords.
  const parts = type.split(new RegExp(primitive.source, 'g'));
  return (
    <span className="method-signature-type">
      {parts.map((part, index) =>
        index % 2 ? (
          <span key={index} className="method-signature-keyword">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </span>
  );
}

/**
 * The participant method as Java declares it ("int countVowels(String text)"),
 * coloured like the editor: primitive types as keywords (not their brackets),
 * the method name as a declaration.
 */
export function MethodSignature({
  returnType,
  owner,
  name,
  parameters,
  wrapsBetween = false,
}: {
  returnType: string;
  /** The class it belongs to, in plain text before the name ("Solution."). */
  owner?: string;
  name: string;
  parameters: Parameter[];
  /** A long one wraps between its parameters: each stays whole, with what follows it. */
  wrapsBetween?: boolean;
}) {
  function part(text: string, kind: 'type' | 'name' | 'parameter') {
    const value = text.trim();
    if (!value) return null;
    if (kind === 'type') return <TypeText type={value} />;
    return <span className={'method-signature-' + kind}>{value}</span>;
  }

  const head = part(returnType, 'type');
  return (
    <code className="method-signature">
      {head}
      {head && ' '}
      {owner && (
        <>
          <span className="method-signature-type">{owner}.</span>
          {/* Where a long one may go on in the next line, not in the middle of a name. */}
          <wbr />
        </>
      )}
      {part(name, 'name')}
      <span className="method-signature-punctuation">(</span>
      {parameters.map((parameter, index) => {
        const type = part(parameter.type, 'type');
        const label = part(parameter.name, 'parameter');
        if (wrapsBetween)
          return (
            <Fragment key={index}>
              {index > 0 && ' '}
              <span className="method-signature-whole">
                {type}
                {type && label && ' '}
                {label}
                {index < parameters.length - 1 ? ',' : ')'}
              </span>
            </Fragment>
          );
        return (
          <Fragment key={index}>
            {index > 0 && (
              <span className="method-signature-punctuation">, </span>
            )}
            {type}
            {type && label && ' '}
            {label}
          </Fragment>
        );
      })}
      {!(wrapsBetween && parameters.length) && (
        <span className="method-signature-punctuation">)</span>
      )}
    </code>
  );
}
