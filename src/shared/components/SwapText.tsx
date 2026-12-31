import { useState } from 'react';
import type { ReactNode } from 'react';

type Shown = { key: string; node: ReactNode };

/**
 * Words that cross-fade in place when they change (swapKey changes): the old ones fade out as the
 * new ones fade in, stacked in one spot, in the page itself (no snapshot of the page). Only the
 * old copy is extra, and it is hidden from assistive tech and from the pointer; it goes when its
 * fade ends. Nothing around moves or re-renders.
 */
export function SwapText({
  swapKey,
  children,
  block = false,
  className = '',
  layerClassName = '',
}: {
  swapKey: string;
  children: ReactNode;
  /** A block of content (e.g. the links at a form's foot) rather than words in a line. */
  block?: boolean;
  className?: string;
  layerClassName?: string;
}) {
  const [shown, setShown] = useState<Shown>({ key: swapKey, node: children });
  const [leaving, setLeaving] = useState<Shown | null>(null);
  if (swapKey !== shown.key) {
    setLeaving(shown);
    setShown({ key: swapKey, node: children });
  }
  const Layer = block ? 'div' : 'span';
  return (
    <Layer
      className={`swap-text${block ? ' swap-text--block' : ''} ${className}`}
    >
      <Layer
        key={swapKey}
        className={`swap-text-layer${leaving ? ' swap-text-layer--in' : ''} ${layerClassName}`}
      >
        {children}
      </Layer>
      {leaving && (
        <Layer
          key={`leaving-${leaving.key}`}
          className={`swap-text-layer swap-text-layer--out ${layerClassName}`}
          aria-hidden="true"
          inert
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) setLeaving(null);
          }}
        >
          {leaving.node}
        </Layer>
      )}
    </Layer>
  );
}
