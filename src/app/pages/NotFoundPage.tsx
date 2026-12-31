import { Link } from 'react-router-dom';
import { PageMessage } from '../../shared/components/PageMessage';

export function NotFoundPage() {
  return (
    <PageMessage
      title="Nie znaleziono strony"
      actions={
        <>
          <Link className="codelobby-button button--primary" to="/">
            Strona główna
          </Link>
          <Link className="codelobby-button button--secondary" to="/lobbies">
            Moje lobby
          </Link>
        </>
      }
    >
      Adres jest błędny albo strona została przeniesiona.
    </PageMessage>
  );
}
