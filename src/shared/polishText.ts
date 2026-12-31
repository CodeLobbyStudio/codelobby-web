import {
  Children,
  cloneElement,
  createElement,
  Fragment,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react';

/**
 * Polish typography, with no-break spaces: a one-letter word (a, i, o, u, w, z) never ends a line,
 * it goes on with the next one; neither do the abbreviations that go before a name or a number
 * (ul., art., ust., pkt, nr); and "r." stays with its year.
 */
export function bindShortWords(text: string) {
  return text
    .replace(/(?<=^|\s)([aiouwz])\s/gi, '$1\u00a0')
    .replace(/(?<=^|\s)(ul\.|art\.|ust\.|pkt|nr)\s/gi, '$1\u00a0')
    .replace(/(\d)\s(r\.)/g, '$1\u00a0$2');
}

/**
 * {@link bindShortWords} through a whole piece of text, links and other HTML in it included, and
 * "e-mail" kept whole (never broken at its hyphen). A component's own children are left as they
 * are (it may want plain text).
 */
export function polishText(node: ReactNode): ReactNode {
  if (typeof node === 'string') {
    const parts = bindShortWords(node).split(/(e-mail)/);
    if (parts.length === 1) return parts[0];
    return parts.map((part, index) =>
      part === 'e-mail'
        ? createElement(
            'span',
            { key: index, style: { whiteSpace: 'nowrap' } },
            part,
          )
        : part,
    );
  }
  if (Array.isArray(node)) return Children.map(node, polishText);
  if (
    isValidElement<{ children?: ReactNode }>(node) &&
    (typeof node.type === 'string' || node.type === Fragment) &&
    node.props.children
  )
    return cloneElement(
      node as ReactElement<{ children?: ReactNode }>,
      undefined,
      polishText(node.props.children),
    );
  return node;
}
