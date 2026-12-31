import { Fragment } from 'react';

/**
 * An e-mail address that, too long for its line, wraps before "@" or a dot (where a reader expects
 * it); only a part too long for a whole line breaks inside (overflow-wrap in the CSS).
 */
export function EmailAddress({ address }: { address: string }) {
  return address.split(/(?=[.@])/).map((part, index) => (
    <Fragment key={index}>
      {index > 0 && <wbr />}
      {part}
    </Fragment>
  ));
}
