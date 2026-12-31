import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type {
  ProfileDetails,
  UserProfile,
} from '../../features/auth/api/profileApi';
import { accountReturnPath } from '../../features/auth/returnPath';
import { session, useSession } from '../../features/auth/session';
import { FormField } from '../../shared/components/FormField';
import { Icon } from '../../shared/components/Icon';
import { useLeaveGuard } from './profile/leaveGuard';
import { profilePaths } from './profile/paths';
import { DONE_MS, LeaveDialog, StateButton } from './profile/ProfileParts';
import { onceNeeded } from '../../shared/onceNeeded';

/** "30 października 2026": when the account was made, without the minute. */
const dayFormat = onceNeeded(
  () => new Intl.DateTimeFormat('pl-PL', { dateStyle: 'long' }),
);

/** "Informacje osobiste": the name (to edit) and the university (from a verified address only). */
export function ProfilePage() {
  const state = useSession();
  if (state.status !== 'authenticated') return null;
  return <PersonalInformation key={state.user.id} user={state.user} />;
}

function profileDetails(user: UserProfile): ProfileDetails {
  return {
    firstName: user.firstName ?? '',
    lastName: user.lastName ?? '',
  };
}

function PersonalInformation({ user }: { user: UserProfile }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const returnTo = accountReturnPath(state?.returnTo);
  const [details, setDetails] = useState(() => profileDetails(user));
  const [errors, setErrors] = useState<{
    firstName?: string;
    lastName?: string;
  }>({});
  const [message, setMessage] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const request = useRef<AbortController | null>(null);
  const persisted = profileDetails(user);
  const changed =
    details.firstName !== persisted.firstName ||
    details.lastName !== persisted.lastName;
  // A name still missing (just signed up, or on the way to a lobby) can be saved as it is: the
  // button then says what is missing.
  const canSave = !persisted.firstName || !persisted.lastName || changed;
  const guard = useLeaveGuard(changed && !saving);

  useEffect(() => () => request.current?.abort(), []);

  // "Zapisano" in green for a moment, then the button fades back to its quiet look.
  useEffect(() => {
    if (!saved) return;
    const timer = window.setTimeout(() => setSaved(false), DONE_MS);
    return () => window.clearTimeout(timer);
  }, [saved]);

  function edit(field: keyof ProfileDetails, value: string) {
    setDetails((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setSaved(false);
    setMessage('');
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current) return;
    const firstName = details.firstName.trim();
    const lastName = details.lastName.trim();
    setErrors({
      firstName: firstName ? undefined : 'Wpisz imię.',
      lastName: lastName ? undefined : 'Wpisz nazwisko.',
    });
    setSaved(false);
    setMessage('');
    if (!firstName || !lastName) {
      const field = !firstName ? 'firstName' : 'lastName';
      event.currentTarget
        .querySelector<HTMLInputElement>(`[name="${field}"]`)
        ?.focus();
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setSaving(true);
    try {
      const updated = await session.saveProfile(
        { firstName, lastName },
        controller.signal,
      );
      setDetails(profileDetails(updated));
      setSaved(true);
      if (returnTo && returnTo !== '/profile') {
        navigate(returnTo, { replace: true });
      }
    } catch (failure) {
      if (
        controller.signal.aborted ||
        (failure instanceof DOMException && failure.name === 'AbortError')
      )
        return;
      setMessage('Nie udało się zapisać danych. Spróbuj ponownie.');
    } finally {
      if (!controller.signal.aborted) {
        request.current = null;
        setSaving(false);
      }
    }
  }

  // The save's state, shown by the button itself (which never moves or changes width): saving,
  // saved, or, under it, what went wrong (the values typed stay as they are).
  const saveState = saving
    ? 'saving'
    : message
      ? 'error'
      : saved
        ? 'saved'
        : 'idle';

  return (
    <div className="profile-page">
      <section className="profile-group" aria-labelledby="name-title">
        <h2 id="name-title" className="profile-section-title">
          Imię i nazwisko
        </h2>
        <form
          className="auth-form profile-name-form"
          onSubmit={(event) => void save(event)}
          noValidate
          aria-busy={saving}
          aria-labelledby="name-title"
        >
          <div className="profile-name-fields">
            <FormField
              label="Imię"
              name="firstName"
              autoComplete="given-name"
              maxLength={80}
              required
              value={details.firstName}
              // Not locked: a locked field would lose the focus of the one who pressed Enter in it.
              readOnly={saving}
              error={errors.firstName}
              onChange={(event) => edit('firstName', event.target.value)}
            />
            <FormField
              label="Nazwisko"
              name="lastName"
              autoComplete="family-name"
              maxLength={80}
              required
              value={details.lastName}
              readOnly={saving}
              error={errors.lastName}
              onChange={(event) => edit('lastName', event.target.value)}
            />
            {/*
              In the fields' row, right of them: built like a field (an unseen label's height
              above), so it stands level with the inputs even when an error opens under one.
            */}
            <div className="form-field profile-save-field">
              <span className="profile-save-spacer" aria-hidden="true">
                &nbsp;
              </span>
              <div className="profile-save-box">
                <StateButton
                  type="submit"
                  className="profile-save"
                  state={saving ? 'busy' : saved ? 'done' : 'idle'}
                  labels={{
                    idle: 'Zapisz zmiany',
                    busy: 'Zapisywanie…',
                    done: 'Zapisano',
                  }}
                  // Saving keeps its look (one request at a time: save() waits for it).
                  disabled={!saving && !canSave}
                  aria-disabled={saving || undefined}
                />
              </div>
            </div>
          </div>
          {/*
            Under the button: what went wrong, in words. A save that went through is said only
            to a screen reader here, the button showing it to the eye.
          */}
          <p
            className="profile-save-status"
            role="status"
            data-state={saveState}
          >
            {saveState === 'error' && (
              <span className="profile-save-message">
                <Icon name="alert" className="profile-save-icon" />
                {message}
              </span>
            )}
            {saveState === 'saved' && (
              <span className="sr-only">Zapisano zmiany</span>
            )}
          </p>
        </form>
      </section>

      <section className="profile-group" aria-labelledby="university-title">
        <h2 id="university-title" className="profile-section-title">
          Dane uczelniane
        </h2>
        <University user={user} />
      </section>

      <p className="profile-since">
        Konto od{' '}
        <time dateTime={user.createdAt}>
          {dayFormat().format(new Date(user.createdAt))}
        </time>
      </p>

      <LeaveDialog
        open={guard.asking}
        onStay={guard.stay}
        onLeave={guard.leave}
      />
    </div>
  );
}

/**
 * Uczelnia, rola, adres uczelniany i numer indeksu: tylko do odczytu. Biorą się z adresu uczelni
 * potwierdzonego przy zakładaniu konta albo logowaniu przez Google, Microsoft lub GitHub
 * (123456@student.pwr.edu.pl → Politechnika Wrocławska, student, 123456), nie z wpisywania.
 */
function University({ user }: { user: UserProfile }) {
  const academic = user.academic;
  if (!academic)
    return (
      <dl className="profile-facts">
        <div className="profile-fact">
          <dt>Uczelnia</dt>
          <dd>
            <span className="profile-fact-empty">Nie potwierdzono</span>
            <span className="profile-fact-hint">
              Uzupełni się, gdy{' '}
              <Link to={profilePaths.email}>zmienisz adres konta</Link> na
              uczelniany.
            </span>
          </dd>
        </div>
        <div className="profile-fact">
          <dt>Numer indeksu</dt>
          <dd>
            <span className="profile-fact-empty">—</span>
          </dd>
        </div>
      </dl>
    );
  const institution =
    academic.institution ??
    academic.email.slice(academic.email.indexOf('@') + 1);
  return (
    <dl className="profile-facts">
      <div className="profile-fact">
        <dt>Uczelnia</dt>
        <dd>{institution}</dd>
      </div>
      {academic.student && (
        <div className="profile-fact">
          <dt>Rola</dt>
          <dd>Student</dd>
        </div>
      )}
      <div className="profile-fact">
        <dt>Adres uczelniany</dt>
        <dd>{academic.email}</dd>
      </div>
      <div className="profile-fact">
        <dt>Numer indeksu</dt>
        <dd>
          {user.studentNumber ?? <span className="profile-fact-empty">—</span>}
          <span className="profile-fact-hint">
            Widoczny dla prowadzącego lobby.
          </span>
        </dd>
      </div>
    </dl>
  );
}
