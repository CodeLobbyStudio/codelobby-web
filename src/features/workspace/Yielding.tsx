import type { ReactNode } from 'react';

/**
 * Text over the code that gives its place up when there is little room: it folds
 * away smoothly (see .workspace-yielding) and screen readers still read it.
 */
export function Yielding({ children }: { children: ReactNode }) {
  return (
    <span className="workspace-yielding">
      <span>{children}</span>
    </span>
  );
}
