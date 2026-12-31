import { useLayoutEffect, useRef } from 'react';
import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { UserProfile } from '../../../features/auth/api/profileApi';
import { EmailAddress } from '../../../features/auth/EmailAddress';
import { isPlainClick, useTransitionNavigate } from '../../pageTransition';
import { Avatar } from '../../../shared/components/Avatar';
import { polishText } from '../../../shared/polishText';
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog';
import { Icon } from '../../../shared/components/Icon';
import { avatarTone, displayName, userRole } from './identity';
import './profile.css';

/** How long the done look ("Zapisano", "Pobrano") stays before the button fades back. */
export const DONE_MS = 1800;

/** How long the spinner goes on turning after its action: longer than its words' fade (380 ms). */
const SPIN_OUT_MS = 600;

type ActionState = 'idle' | 'busy' | 'done';

const actionStates = ['idle', 'busy', 'done'] as const;

/**
 * A main button that shows by itself how its action went: its words at rest, a spinner and the
 * busy words while it runs, then for a moment green with a check drawn and the done words, after
 * which it fades back slowly (profile.css). All the words lie in one place and only the current
 * one is seen and read: it is as wide as the longest and keeps its width through the states.
 */
export function StateButton({
  state,
  labels,
  className = '',
  ...rest
}: {
  state: ActionState;
  labels: Record<ActionState, string>;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'>) {
  const button = useRef<HTMLButtonElement>(null);
  const was = useRef(state);
  // Coming back from "done" it fades slowly (data-settling); any other change is quick.
  useLayoutEffect(() => {
    const element = button.current;
    const from = was.current;
    was.current = state;
    if (!element || from !== 'done' || state === 'done') return;
    element.setAttribute('data-settling', '');
    const timer = window.setTimeout(
      () => element.removeAttribute('data-settling'),
      600,
    );
    return () => {
      window.clearTimeout(timer);
      element.removeAttribute('data-settling');
    };
  }, [state]);
  // The spinner turns only where it can be seen: while the action runs and for the moment its
  // words take to fade out after (data-spinning, profile.css). Left turning unseen at rest, it
  // woke the page a few times a second for as long as the profile stood open.
  const spinStop = useRef<number>(undefined);
  useLayoutEffect(() => {
    const element = button.current;
    if (!element || state !== 'busy') return;
    window.clearTimeout(spinStop.current);
    element.setAttribute('data-spinning', '');
    return () => {
      spinStop.current = window.setTimeout(
        () => element.removeAttribute('data-spinning'),
        SPIN_OUT_MS,
      );
    };
  }, [state]);
  return (
    <button
      ref={button}
      className={`codelobby-button button--primary profile-button profile-state-button ${className}`.trim()}
      data-state={state}
      aria-busy={state === 'busy' || undefined}
      {...rest}
    >
      {actionStates.map((face) => (
        <span
          key={face}
          className="profile-state-face"
          data-face={face}
          aria-hidden={face !== state || undefined}
        >
          {face === 'busy' && (
            <span className="auth-spinner" aria-hidden="true" />
          )}
          {face === 'done' && <Icon name="check" />}
          {labels[face]}
        </span>
      ))}
    </button>
  );
}

/** Settings one under another, a thin line between each two. */
export function SettingsList({ children }: { children: ReactNode }) {
  return <div className="profile-rows">{children}</div>;
}

/** One setting: what it is (and what it is now), and on the right what can be done with it. */
export function SettingRow({
  label,
  value,
  hint,
  action,
  children,
}: {
  label?: string;
  value?: ReactNode;
  hint?: ReactNode;
  action?: ReactNode;
  /** Under the hint: a status after the action ("Plik został pobrany."), an error. */
  children?: ReactNode;
}) {
  return (
    <div className="profile-row">
      <div className="profile-row-text">
        {label && <p className="profile-row-label">{label}</p>}
        {value && <p className="profile-row-value">{value}</p>}
        {hint && <p className="profile-row-hint">{polishText(hint)}</p>}
        {children}
      </div>
      {action && <div className="profile-row-action">{action}</div>}
    </div>
  );
}

/**
 * A button to an operation's own screen (a new address, the password, signing out everywhere,
 * deleting the account): the whole picture fades into it, as into "Wylogować się?". The screen
 * knows it was opened from here, so "Anuluj" simply goes back.
 */
export function OperationLink({
  to,
  danger = false,
  children,
}: {
  to: string;
  danger?: boolean;
  children: ReactNode;
}) {
  const navigate = useTransitionNavigate();
  const state = { fromProfile: true };
  return (
    <Link
      to={to}
      state={state}
      className={`codelobby-button button--secondary profile-action${danger ? ' profile-action--danger' : ''}`}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        navigate(to, { state }, 'page-transition-fade');
      }}
    >
      {children}
    </Link>
  );
}

/** The person in the profile's side navigation: their circle, name and role (or address). */
export function ProfileIdentity({ user }: { user: UserProfile }) {
  const name = displayName(user);
  const role = userRole(user);
  return (
    <div className="profile-identity">
      <Avatar
        className="logout-account-avatar profile-identity-avatar"
        name={name || user.email}
        tone={avatarTone(user)}
      />
      <p className="profile-identity-text">
        <span className="profile-identity-name" title={name || user.email}>
          {name || user.email}
        </span>
        {(role || name) && (
          <span className="profile-identity-detail">
            {role ?? <EmailAddress address={user.email} />}
          </span>
        )}
      </p>
    </div>
  );
}

/** On an operation's screen, under its title: whose account it is, as on "Wylogować się?". */
export function AccountWho({ user }: { user: UserProfile }) {
  const name = displayName(user);
  return (
    <p className="account-who">
      <span className="sr-only">Konto </span>
      {name && (
        <span className="account-who-name" title={name}>
          {name}
        </span>
      )}{' '}
      <span className="account-who-email">
        <EmailAddress address={user.email} />
      </span>
    </p>
  );
}

/**
 * "Masz niezapisane zmiany": asked before a link leaves the page with changes not saved. Escape,
 * like "Zostań", keeps the page as it is.
 */
export function LeaveDialog({
  open,
  onStay,
  onLeave,
}: {
  open: boolean;
  onStay: () => void;
  onLeave: () => void;
}) {
  return (
    // The strong button keeps what was typed; the quiet one throws it away.
    <ConfirmDialog
      open={open}
      title="Masz niezapisane zmiany"
      keep="Zostań"
      go="Wyjdź bez zapisywania"
      strong="keep"
      onKeep={onStay}
      onGo={onLeave}
    >
      Jeśli wyjdziesz teraz, zmienione imię i nazwisko nie zostaną zapisane.
    </ConfirmDialog>
  );
}
