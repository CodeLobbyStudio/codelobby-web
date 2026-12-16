/**
 * A pause this long between two turns of the wheel ends a scroll (ms), or twice the last one: a
 * wheel spinning free sends its last turns further and further apart.
 */
const pauseMs = 150;

let last = { at: -Infinity, gap: 0, by: 0, pace: 0 };
/** Until a turn is noted, any turn counts as the person's own. */
let began = Infinity;

/**
 * Whether the wheel's turn starts a scroll of its own. A touchpad let go of, or a wheel spinning
 * free, goes on sending turns for up to a second: the same way, each no bigger than the one before.
 * A busy page gets several of them as one: that one is bigger, but not quicker.
 */
function startsAnew(gap: number, by: number, pace: number) {
  return (
    gap > Math.max(pauseMs, last.gap * 2) ||
    by * last.by < 0 ||
    (Math.abs(by) > Math.abs(last.by) * 1.5 + 4 && pace > last.pace * 1.5)
  );
}

/** Notes when each scroll by the wheel or touchpad began. Gives back what stops it. */
export function followWheel() {
  const note = ({ timeStamp, deltaY }: WheelEvent) => {
    const gap = timeStamp - last.at;
    const pace = Math.abs(deltaY) / Math.max(8, gap);
    const anew = startsAnew(gap, deltaY, pace);
    if (anew) began = timeStamp;
    last = { at: timeStamp, gap: anew ? 0 : gap, by: deltaY, pace };
  };
  // Before anything else hears of the turn.
  const options = { passive: true, capture: true };
  window.addEventListener('wheel', note, options);
  return () => window.removeEventListener('wheel', note, options);
}

/** When the scroll the last turn of the wheel belongs to began (as performance.now()). */
export function scrollBegan() {
  return began;
}
