const round = 2 * Math.PI * 44;

/** The time left as a ring that empties, with the minutes in the middle (words say it beside). */
export function SessionRing({
  minutes,
  share,
}: {
  minutes?: number;
  share: number;
}) {
  return (
    <span className="lobby-clock-ring" aria-hidden="true">
      <svg viewBox="0 0 100 100">
        <circle className="lobby-clock-track" cx="50" cy="50" r="44" />
        <circle
          className="lobby-clock-arc"
          cx="50"
          cy="50"
          r="44"
          strokeDasharray={round}
          strokeDashoffset={round * (1 - share)}
        />
      </svg>
      <span className="lobby-clock-minutes">
        <strong>{minutes ?? '–'}</strong>
        <small>min</small>
      </span>
    </span>
  );
}
