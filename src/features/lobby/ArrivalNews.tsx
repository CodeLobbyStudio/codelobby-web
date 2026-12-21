import { useEffect, useRef, useState } from 'react';
import { polish } from '../workspace/runTypes';

/** What a screen reader is told when somebody comes: others see a new chip pop in. */
export function ArrivalNews({
  people,
  seats,
}: {
  people: readonly { userId: number; displayName?: string | null }[];
  seats: number;
}) {
  const [news, setNews] = useState('');
  const known = useRef<Set<string>>(undefined);
  const came = useRef<string[]>([]);
  const list = useRef(people);
  useEffect(() => {
    list.current = people;
  });
  const ids = people.map(({ userId }) => userId).join(' ');
  useEffect(() => {
    const before = known.current;
    known.current = new Set(ids.split(' '));
    // Those here already when the room opens are read with the page.
    if (before)
      for (const { userId, displayName } of list.current)
        if (!before.has(String(userId)))
          came.current.push(displayName ?? 'uczestnik');
    if (!came.current.length) return;
    // A whole group coming at once is one sentence, not twenty.
    const timer = window.setTimeout(() => {
      const names = came.current;
      came.current = [];
      const count = names.length;
      setNews(
        `${
          count === 1
            ? `Dołącza ${names[0]}`
            : `${polish(count, 'Dołączyła', 'Dołączyły', 'Dołączyło')} ${count} ${polish(count, 'osoba', 'osoby', 'osób')}`
        }. W lobby ${list.current.length} z ${seats}.`,
      );
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [ids, seats]);
  return (
    <p className="sr-only" role="status">
      {news}
    </p>
  );
}
