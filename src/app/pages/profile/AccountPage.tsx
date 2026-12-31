import { useEffect, useState } from 'react';
import { useSession } from '../../../features/auth/session';
import { Icon } from '../../../shared/components/Icon';
import { providerList } from './identity';
import { clearProfileNotice, peekProfileNotice } from './notice';
import { profilePaths } from './paths';
import { useFreshAccount } from './useFreshAccount';
import { Devices } from './Devices';
import { missingProviders, signInWays } from './identity';
import { OperationLink, SettingRow, SettingsList } from './ProfileParts';

/**
 * "Konto i bezpieczeństwo": "Dane logowania" (the address and the password, alike: what it is and
 * what it is now on the left, the action on the right) and "Zalogowane urządzenia" (each with its own
 * way out, then the one for all of them); what an operation does in full is said on its own screen.
 * Back from one, a line says how it went.
 */
export function AccountPage() {
  const state = useSession();
  // The line an operation's screen left on its way back here (shown once).
  const [notice] = useState(peekProfileNotice);
  useEffect(() => clearProfileNotice(), []);
  useFreshAccount();
  if (state.status !== 'authenticated') return null;
  const { user } = state;
  const hasPassword = user.hasPassword !== false;
  return (
    <div className="profile-page">
      {notice && (
        <p className="profile-notice" role="status">
          <Icon name="checkCircle" /> {notice}
        </p>
      )}

      <section className="profile-group" aria-labelledby="sign-in-title">
        <h2
          id="sign-in-title"
          className="profile-section-title profile-block-title"
        >
          Dane logowania
        </h2>
        <SettingsList>
          <SettingRow
            label="Adres e-mail"
            value={user.email}
            action={
              <OperationLink to={profilePaths.email}>
                Zmień e-mail
              </OperationLink>
            }
          />
          <SettingRow
            label="Hasło"
            value={hasPassword ? 'Ustawione' : 'Nie ustawiono'}
            // Without a password, what the account signs in with instead.
            hint={
              hasPassword ? undefined : `Logujesz się przez ${providerList()}.`
            }
            action={
              <OperationLink to={profilePaths.password}>
                {hasPassword ? 'Zmień hasło' : 'Ustaw hasło'}
              </OperationLink>
            }
          />
          {user.signInMethods && (
            <SettingRow
              label="Sposoby logowania"
              value={signInWays(user.signInMethods)}
              hint={
                missingProviders(user.signInMethods).length
                  ? `Możesz też wejść przez ${missingProviders(user.signInMethods).join(' lub ')}, jeśli masz tam ten sam adres e-mail.`
                  : undefined
              }
            />
          )}
        </SettingsList>
      </section>

      <section className="profile-group" aria-labelledby="sessions-title">
        <h2
          id="sessions-title"
          className="profile-section-title profile-block-title"
        >
          Zalogowane urządzenia
        </h2>
        <SettingsList>
          <Devices />
          <SettingRow
            // The details (this device at once, the others within 15 minutes) are on its screen.
            hint="Wylogujemy Cię ze wszystkich urządzeń, także z tego."
            action={
              <OperationLink to={profilePaths.sessions}>
                Wyloguj ze wszystkich urządzeń
              </OperationLink>
            }
          />
        </SettingsList>
      </section>
    </div>
  );
}
