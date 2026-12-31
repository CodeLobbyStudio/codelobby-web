import './session-pending.css';

/**
 * While a saved session is restored: an empty page, as it usually takes a moment and a "checking"
 * screen would only flash. Screen readers hear it at once; when it takes long (a slow server), the
 * line comes into sight. Not a .loading-indicator: page changes would wait for it.
 */
export function SessionPending({ layout }: { layout: 'account' | 'auth' }) {
  return (
    <div className={`${layout}-layout content-width`} aria-busy="true">
      <p className="session-pending" role="status">
        Ładowanie konta…
      </p>
    </div>
  );
}
