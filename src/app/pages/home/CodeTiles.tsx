import type { CSSProperties } from 'react';

/** Characters on the pastel tiles of the lobby code, in two groups of four like in the app. */
export function CodeTiles({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  return (
    <span className={`home-tiles ${className}`} aria-hidden="true">
      {[...text].map((character, index) => (
        <span
          key={index}
          data-tone={index % 8}
          style={{ '--index': index } as CSSProperties}
        >
          <span>{character}</span>
        </span>
      ))}
    </span>
  );
}
