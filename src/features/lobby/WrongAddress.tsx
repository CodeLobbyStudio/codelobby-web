import { Link } from 'react-router-dom';
import { PageMessage } from '../../shared/components/PageMessage';

/** The editor's or a solution's address with a damaged number: what is wrong, and the way out. */
export function WrongAddress({
  title,
  lobbyId,
  back,
}: {
  title: string;
  lobbyId: number | null;
  /** What the way back to the lobby is called, when at least its number is good. */
  back: string;
}) {
  return (
    <PageMessage
      title={title}
      announce
      actions={
        <Link
          className="codelobby-button button--primary"
          to={lobbyId === null ? '/lobbies' : `/lobbies/${lobbyId}`}
        >
          {lobbyId === null ? 'Moje lobby' : back}
        </Link>
      }
    >
      Sprawdź, czy link jest cały.
    </PageMessage>
  );
}
