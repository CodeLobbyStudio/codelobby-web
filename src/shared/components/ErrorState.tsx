import { Button } from './Button';
import { PageMessage } from './PageMessage';

/** In place of a page that failed: what happened, once more, and a way out that always works. */
export function ErrorState({ onRetry }: { onRetry?: () => void }) {
  return (
    <PageMessage
      title="Coś poszło nie tak"
      actions={
        <>
          {onRetry && <Button onClick={onRetry}>Spróbuj ponownie</Button>}
          {/* A plain link: the page is loaded anew, whatever broke in this one. */}
          <a className="codelobby-button button--secondary" href="/">
            Strona główna
          </a>
        </>
      }
    >
      Nie udało się wyświetlić tej strony. Spróbuj ponownie, a jeśli problem się
      powtarza, wróć na stronę główną.
    </PageMessage>
  );
}
