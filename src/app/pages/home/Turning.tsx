import { useState } from 'react';

/** Words that give way to the next ones: the old go out while the new come in, in the same place. */
export function Turning({ words }: { words: string }) {
  const [{ now, gone }, turn] = useState({ now: words, gone: '' });
  if (now !== words) turn({ now: words, gone: now });
  return (
    <span className="home-turn">
      <span key={now}>{now}</span>
      {gone && (
        <span
          key={`${gone}→${now}`}
          aria-hidden="true"
          onAnimationEnd={() => turn({ now, gone: '' })}
        >
          {gone}
        </span>
      )}
    </span>
  );
}
