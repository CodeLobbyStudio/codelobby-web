import { Code } from './Code';
import { startCode } from './tryScripts';

/** A picture of the code the editor starts with, in the same place to the pixel. */
export function StillCode({
  leaves,
  onGone,
}: {
  /** The editor under it has drawn the same: it goes out. */
  leaves?: boolean;
  onGone?: () => void;
}) {
  return (
    <div
      className="home-try-still"
      aria-hidden="true"
      data-leaves={leaves || undefined}
      onAnimationEnd={onGone}
    >
      <Code lines={startCode.trimEnd().split('\n')} />
    </div>
  );
}
