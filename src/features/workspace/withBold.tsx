import type { ReactNode } from 'react';

/**
 * Text with **bold** between double asterisks: the mark people type without thinking and paste from
 * elsewhere, which otherwise stood in the task as bare asterisks. `render` draws the words inside and outside.
 */
export function withBold(text: string, render: (part: string) => ReactNode) {
  return text
    .split(/\*\*(?!\s)([^*\r\n]+)(?<!\s)\*\*/g)
    .map((part, index) =>
      index % 2 ? (
        <strong key={index}>{render(part)}</strong>
      ) : (
        <span key={index}>{render(part)}</span>
      ),
    );
}
