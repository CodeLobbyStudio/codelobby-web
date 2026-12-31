import { Icon } from '../../shared/components/Icon';
import { useCopy } from './useCopy';

/**
 * The code of a session waiting for its start, on its row in „Moje lobby”: what its host is asked
 * for most then. A click copies it and says so in the same place; the row under it stays a link.
 * All it can say lies there at once, one over another, so the words change places both ways and the
 * sheets turn into the tick without anything jumping (lobby-showcase.css).
 */
export function RowCode({ code }: { code: string }) {
  const [state, copy] = useCopy(code);
  return (
    <>
      <button
        type="button"
        className="lobby-row-code"
        data-state={state}
        aria-label={`Skopiuj kod ${code.split('').join(' ')}`}
        onClick={() => void copy()}
      >
        <span className="lobby-row-code-face" data-face="idle">
          <small>Kod</small>
          <strong>
            {code.slice(0, 4)} {code.slice(4)}
          </strong>
        </span>
        <span className="lobby-row-code-face" data-face="done">
          Skopiowano
        </span>
        <span className="lobby-row-code-face" data-face="failed">
          Nie udało się
        </span>
        <span className="lobby-row-code-mark">
          <Icon name="copy" />
          <Icon name="check" />
        </span>
      </button>
      <span className="sr-only" role="status">
        {state === 'done'
          ? 'Kod skopiowany.'
          : state === 'failed'
            ? 'Nie udało się skopiować kodu.'
            : ''}
      </span>
    </>
  );
}
