import { initials, type AvatarTone } from '../avatar';

/**
 * A person's circle. CodeLobby keeps no photos, so it is always the stand-in: their initials on
 * one of the lobby's colors ("?" without a name). Decoration only: the name is written beside it.
 */
export function Avatar({
  name,
  tone,
  className,
  swap,
}: {
  name?: string | null;
  tone: AvatarTone;
  className: string;
  /** Another person may take its place: the circle stays, its colour and letters change (SubjectSwap). */
  swap?: string;
}) {
  const letters = name ? initials(name) : '?';
  return (
    <span
      className={className}
      data-tone={tone}
      data-swap-box={swap}
      aria-hidden="true"
    >
      {swap ? <span data-swap={swap}>{letters}</span> : letters}
    </span>
  );
}
