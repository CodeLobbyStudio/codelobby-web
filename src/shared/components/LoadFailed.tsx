import { Button } from './Button';

/**
 * In place of what did not come: why, and once more. Calm, as nothing the person did went wrong: no red
 * frame, one line with the button at its end (styles.css: load-failed).
 */
export function LoadFailed({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="load-failed" role="alert">
      <p>{message}</p>
      <Button variant="secondary" onClick={onRetry}>
        Spróbuj ponownie
      </Button>
    </div>
  );
}
