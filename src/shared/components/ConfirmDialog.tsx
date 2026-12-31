import { useEffect, useId, useRef, type ReactNode } from 'react';
import { closeGently, openAsking } from '../closeGently';
import { Button } from './Button';
import './asks.css';

/**
 * A question over the page before something that cannot simply be taken back. Escape and the first
 * button keep everything as it is; so does the keyboard, which stands on that button as it opens. The
 * dialog's look is the profile's (profile.css: profile-dialog).
 */
export function ConfirmDialog({
  open,
  title,
  children,
  keep,
  go,
  strong = 'go',
  danger = false,
  busy = false,
  busyLabel,
  problem,
  onKeep,
  onGo,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  /** The safe answer and the one that does it. */
  keep: string;
  go: string;
  /** Which of the two is filled: the likely one, or the one that loses nothing. */
  strong?: 'keep' | 'go';
  /** What it does is lost for good: the button is red. */
  danger?: boolean;
  busy?: boolean;
  busyLabel?: string;
  /** What went wrong the last time. */
  problem?: ReactNode;
  onKeep: () => void;
  onGo: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const safe = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open) {
      openAsking(element);
      safe.current?.querySelector('button')?.focus();
    } else void closeGently(element);
  }, [open]);
  const titleId = useId();
  const stay = (
    <span ref={safe} key="keep">
      <Button
        variant={strong === 'keep' ? 'primary' : 'secondary'}
        className="profile-button"
        onClick={onKeep}
        disabled={busy}
      >
        {keep}
      </Button>
    </span>
  );
  const act = (
    <Button
      key="go"
      variant={strong === 'go' ? 'primary' : 'secondary'}
      className={`profile-button${danger ? ' profile-button--danger' : ''}`}
      onClick={onGo}
      loading={busy}
      loadingLabel={busyLabel}
    >
      {go}
    </Button>
  );
  return (
    <dialog
      ref={dialog}
      className="profile-dialog asks"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onKeep();
      }}
    >
      <h2 id={titleId}>{title}</h2>
      <p>{children}</p>
      {problem && (
        <p className="profile-dialog-problem" role="alert">
          {problem}
        </p>
      )}
      <div className="profile-dialog-actions">
        {strong === 'keep' ? [act, stay] : [stay, act]}
      </div>
    </dialog>
  );
}
