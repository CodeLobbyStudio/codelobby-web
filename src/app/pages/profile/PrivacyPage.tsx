import { useEffect, useState } from 'react';
import { accountApi } from '../../../features/auth/api/accountApi';
import { session, useSession } from '../../../features/auth/session';
import { useAccountAction } from '../accountAction';
import { profilePaths } from './paths';
import {
  DONE_MS,
  OperationLink,
  SettingRow,
  SettingsList,
  StateButton,
} from './ProfileParts';

/** Saves the JSON as a file the browser downloads. */
function download(data: unknown, name: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * "Dane i prywatność" (GDPR): a copy of everything the account holds (its main action), and apart,
 * in a block of its own with a warning, deleting the account for good, on a screen of its own that
 * says in full what goes and what stays. After the copy the button shows "Pobrano" for a moment;
 * a screen reader hears only what the page knows: the file was made and handed to the browser (not
 * whether the browser saved it).
 */
export function PrivacyPage() {
  const state = useSession();
  /** The file handed to the browser, once it has been. */
  const [handed, setHanded] = useState('');
  /** "Pobrano" on the button, for a moment after the file is handed over. */
  const [done, setDone] = useState(false);
  const { busy, problem, run } = useAccountAction();
  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => setDone(false), DONE_MS);
    return () => window.clearTimeout(timer);
  }, [done]);
  if (state.status !== 'authenticated') return null;
  return (
    <div className="profile-page">
      <section className="profile-group" aria-labelledby="copy-title">
        <h2
          id="copy-title"
          className="profile-section-title profile-block-title"
        >
          Kopia danych
        </h2>
        <SettingsList>
          <SettingRow
            hint="Pobierz kopię swoich danych z CodeLobby w pliku JSON."
            action={
              <StateButton
                type="button"
                state={busy ? 'busy' : done ? 'done' : 'idle'}
                labels={{
                  idle: 'Pobierz dane',
                  busy: 'Pobieranie…',
                  done: 'Pobrano',
                }}
                aria-disabled={busy || undefined}
                onClick={() => {
                  if (busy) return;
                  void run(async (signal) => {
                    setHanded('');
                    setDone(false);
                    const data = await session.call((token) =>
                      accountApi.exportData(token, signal),
                    );
                    const day = new Date().toISOString().slice(0, 10);
                    const name = `codelobby-dane-${day}.json`;
                    download(data, name);
                    setHanded(name);
                    setDone(true);
                  });
                }}
              />
            }
          >
            {/* Said to a screen reader; the button shows it to the eye. */}
            <p className="sr-only" role="status">
              {handed ? `Pobrano plik ${handed}.` : ''}
            </p>
            {problem && (
              <p className="profile-row-problem" role="alert">
                {problem}
              </p>
            )}
          </SettingRow>
        </SettingsList>
      </section>

      <section className="profile-group" aria-labelledby="delete-title">
        <h2
          id="delete-title"
          className="profile-section-title profile-block-title"
        >
          Usunięcie konta
        </h2>
        <SettingsList>
          <SettingRow
            hint="Trwale usuń konto i swoje dane osobowe."
            action={
              <OperationLink to={profilePaths.deletion} danger>
                Usuń konto
              </OperationLink>
            }
          />
        </SettingsList>
      </section>
    </div>
  );
}
