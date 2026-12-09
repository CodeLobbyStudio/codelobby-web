import { Fragment } from 'react';
import { tokenizeJavaValue } from './javaValueTokens';
import './method-signature.css';

/** After a comma with no space behind it: where a list written "[1,2,3]" may wrap. */
const afterComma = /(?<=,)(?!\s)/;

/**
 * A Java value coloured like the editor: only its literals and keywords. A breakable one may also
 * wrap after a comma without a space, so no number is cut in half.
 */
export function JavaValue({
  text,
  breakable = false,
}: {
  text: string;
  breakable?: boolean;
}) {
  return (
    <>
      {tokenizeJavaValue(text).map((token, index) => {
        if (token.kind !== 'plain')
          return (
            <span key={index} className={'java-value-' + token.kind}>
              {token.text}
            </span>
          );
        if (!breakable) return token.text;
        return token.text.split(afterComma).map((part, at) => (
          <Fragment key={index + '-' + at}>
            {part}
            {part.endsWith(',') && <wbr />}
          </Fragment>
        ));
      })}
    </>
  );
}
