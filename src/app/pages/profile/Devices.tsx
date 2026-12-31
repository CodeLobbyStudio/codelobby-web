import { onceNeeded } from '../../../shared/onceNeeded';
import { useEffect, useRef, useState } from 'react';
import { devicesApi, type Device } from '../../../features/auth/api/devicesApi';
import {
  knownDevices,
  rememberDevices,
} from '../../../features/auth/devicesAhead';
import { session } from '../../../features/auth/session';
import { ApiError } from '../../../shared/api/http';
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog';
import { polishText } from '../../../shared/polishText';
import { RowsMotion } from '../../../features/lobby/RowsMotion';
import { SettingRow } from './ProfileParts';

const when = onceNeeded(
  () =>
    new Intl.DateTimeFormat('pl-PL', {
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
    }),
);

/** So many are shown at first: signing in again and again (a private window) makes the list long. */
const firstShown = 5;

/**
 * Where the account is signed in, this browser first. Got ready as the profile opens (devicesAhead); while
 * it is still on its way there is the place of its first row, as this browser is always on it. When it does
 * not come, the row under it that signs out everywhere is there all the same.
 */
export function Devices() {
  const user = session.getCurrentUser()?.id;
  const [devices, setDevices] = useState(() => knownDevices(user));
  const [failed, setFailed] = useState(false);
  const [all, setAll] = useState(false);
  // One hidden row is no shorter than the button in its place.
  const shown =
    all || !devices || devices.length <= firstShown + 1
      ? devices
      : devices.slice(0, firstShown);
  /** The one a click asks about; its name stays in the question while that goes away. */
  const [asked, setAsked] = useState<Device>();
  const [asking, setAsking] = useState(false);
  const [ending, setEnding] = useState(false);
  const [said, setSaid] = useState('');
  const [problem, setProblem] = useState('');
  const place = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const asked = new AbortController();
    devicesApi.list(asked.signal).then(
      (list) => {
        if (user !== undefined) rememberDevices(user, list);
        setDevices(list);
      },
      () => {
        if (!asked.signal.aborted) setFailed(true);
      },
    );
    return () => asked.abort();
  }, [user]);

  // The button that was pressed goes with its row: what was done takes the focus once the question is gone
  // (the list itself has no box of its own, so it cannot).
  const ended = useRef(false);
  const done = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (asking || !ended.current) return;
    ended.current = false;
    done.current?.focus({ preventScroll: true });
  }, [asking]);

  async function signOut({ id, device }: Device) {
    setEnding(true);
    setProblem('');
    try {
      await devicesApi.signOut(id, new AbortController().signal);
    } catch (failure) {
      // Ended meanwhile, there or by its age: it is gone all the same.
      if (!(failure instanceof ApiError && failure.status === 404)) {
        setProblem(
          'Nie udało się wylogować tego urządzenia. Spróbuj ponownie.',
        );
        setEnding(false);
        return;
      }
    }
    // The button keeps saying what it does until the question has folded up.
    ended.current = true;
    setAsking(false);
    const left = devices?.filter((one) => one.id !== id);
    if (user !== undefined && left) rememberDevices(user, left);
    setDevices(left);
    setSaid(`Wylogowano: ${device ?? 'nieznane urządzenie'}.`);
  }

  return (
    <div ref={place} tabIndex={-1} className="profile-devices">
      {!devices && !failed && (
        <div className="profile-device-coming" aria-hidden="true">
          <SettingRow label="&nbsp;" hint="&nbsp;" />
        </div>
      )}
      <RowsMotion rows={shown?.map(({ id }) => id).join() ?? ''}>
        {shown?.map((device) => (
          <SettingRow
            key={device.id}
            label={device.device ?? 'Nieznane urządzenie'}
            hint={
              device.current
                ? 'To urządzenie'
                : `Ostatnio używane ${when().format(new Date(device.lastUsedAt))}`
            }
            action={
              device.current ? undefined : (
                <button
                  type="button"
                  className="codelobby-button button--secondary profile-action"
                  aria-label={`Wyloguj: ${device.device ?? 'nieznane urządzenie'}`}
                  onClick={() => {
                    setProblem('');
                    setEnding(false);
                    setAsked(device);
                    setAsking(true);
                  }}
                >
                  Wyloguj
                </button>
              )
            }
          />
        ))}
        {devices && shown && shown.length < devices.length && (
          <button
            type="button"
            className="codelobby-button button--secondary profile-action profile-devices-more"
            data-grows=""
            onClick={() => {
              setAll(true);
              place.current?.focus({ preventScroll: true });
            }}
          >
            Pokaż pozostałe ({devices.length - shown.length})
          </button>
        )}
      </RowsMotion>
      <ConfirmDialog
        open={asking}
        title="Wylogować to urządzenie?"
        keep="Anuluj"
        go="Wyloguj"
        busy={ending}
        busyLabel="Wylogowywanie…"
        problem={problem}
        onKeep={() => setAsking(false)}
        onGo={() => asked && void signOut(asked)}
      >
        {asked &&
          polishText(
            // Two of the same browser are told apart by when they were last used.
            `${asked.device ?? 'Nieznane urządzenie'}, ostatnio używane ${when().format(new Date(asked.lastUsedAt))}. Trzeba będzie zalogować się tam ponownie. Wylogowanie może potrwać do 15\u00a0minut.`,
          )}
      </ConfirmDialog>
      <p ref={done} tabIndex={-1} className="sr-only" role="status">
        {said}
      </p>
    </div>
  );
}
