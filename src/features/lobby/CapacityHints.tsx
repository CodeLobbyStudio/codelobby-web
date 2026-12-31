import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../shared/components/Icon';
import {
  lobbyEstimateText,
  queueText,
  sessionEstimateText,
  sessionResultsParts,
} from './capacity';
import { useCapacity } from './useCapacity';

/*
 * Plain lines of muted text about how long grading takes. Each one asks the server only
 * while it is on the page and stays away while the capacity is unknown.
 */

/** „Utwórz lobby”: grading after a session with these participants and tasks. */
export function SessionEstimateHint({
  participants,
  tasks,
  className,
  short = false,
  ranking = true,
}: {
  participants: number;
  tasks: number;
  className?: string;
  /** Without references there is no ranking: the results come right after the tests. */
  ranking?: boolean;
  /** Only the time and the number of grades, with a clock; the rest on hover. */
  short?: boolean;
}) {
  const capacity = useCapacity();
  // The short line keeps its place while the capacity loads, then its words come in softly:
  // the step under it does not jump when they arrive. As much place as they take, which on a phone
  // is three lines (unseen: only the numbers will differ).
  if (!capacity)
    return short ? (
      <p
        className={className}
        data-pending=""
        aria-hidden="true"
        style={{ visibility: 'hidden' }}
      >
        <Icon name="clock" />
        {ranking
          ? 'Wyniki będą gotowe ok. 12–21 min po uruchomieniu testów: najpierw testy ok. 1 min, potem ranking szybkości.'
          : 'Wyniki będą gotowe ok. 1 min po uruchomieniu testów.'}
      </p>
    ) : null;
  const full = sessionEstimateText(capacity, participants, tasks);
  if (!short) return <p className={className}>{full}</p>;
  // The same sentence as sessionResultsText; only its numbers count to a new value.
  const { low, high, tests, guess } = sessionResultsParts(
    capacity,
    participants,
    tasks,
  );
  if (!ranking)
    return (
      <p className={className}>
        <Icon name="clock" />
        Wyniki będą gotowe ok. <Count value={tests} /> min po uruchomieniu
        testów.
        {guess && ' To wstępny szacunek.'}
      </p>
    );
  return (
    <p className={className} title={full}>
      <Icon name="clock" />
      Wyniki będą gotowe ok. <Count value={low} />
      <RangeTail high={high} open={low !== high} /> min po uruchomieniu testów:
      najpierw testy ok. <Count value={tests} /> min, potem ranking szybkości.
      {guess && ' To wstępny szacunek.'}
    </p>
  );
}

/**
 * A whole number that counts to its new value over a third of a second instead of jumping.
 * With reduced motion it changes at once.
 */
function Count({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    if (start === value) return;
    const still = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    // One clock for the start and every frame: a frame's own timestamp may count from elsewhere.
    const began = performance.now();
    let frame = 0;
    const step = () => {
      const elapsed = performance.now() - began;
      const progress = still ? 1 : Math.min(1, Math.max(0, elapsed) / 320);
      const eased = 1 - (1 - progress) ** 3;
      const current = Math.round(start + (value - start) * eased);
      from.current = current;
      setShown(current);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  // As wide as its digits, so 9 → 10 widens the line smoothly instead of pushing the text.
  return (
    <span
      className="capacity-count"
      style={{ width: `${String(shown).length}ch` }}
    >
      {shown}
    </span>
  );
}

/** How long the upper end of a range takes to slide in or out. */
const TAIL_MS = 320;

/**
 * „–9” after the lower end of a range. It slides open, and when the range becomes a single
 * number it slides shut before it goes, so the rest of the sentence moves smoothly.
 */
function RangeTail({ high, open }: { high: number; open: boolean }) {
  const [kept, setKept] = useState<number | null>(open ? high : null);
  if (open && kept !== high) setKept(high);
  useEffect(() => {
    if (open || kept === null) return;
    const timer = setTimeout(() => setKept(null), TAIL_MS);
    return () => clearTimeout(timer);
  }, [open, kept]);
  if (kept === null) return null;
  return (
    <span
      className="capacity-range-tail"
      data-closing={open ? undefined : ''}
      aria-hidden={open ? undefined : true}
    >
      <span>
        {/* Spaced by CSS: copied and read aloud it stays „7–11”. */}
        <span className="capacity-dash">–</span>
        <Count value={kept} />
      </span>
    </span>
  );
}

/** A waiting lobby: grading after everyone hands in every task. */
export function LobbyEstimateHint({
  submissions,
  className,
}: {
  submissions: number;
  className?: string;
}) {
  const capacity = useCapacity();
  if (!capacity) return null;
  return (
    <p className={className}>{lobbyEstimateText(capacity, submissions)}</p>
  );
}

/** The grades waiting on the server; nothing while its queue is empty. */
export function GradingQueueHint({ className }: { className?: string }) {
  const capacity = useCapacity();
  const text = capacity && queueText(capacity);
  return text ? <p className={className}>{text}</p> : null;
}
