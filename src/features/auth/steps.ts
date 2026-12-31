import type { Location } from 'react-router-dom';
import { ApiError } from '../../shared/api/http';
import type { CodeSent } from './api/authApi';
import { accountReturnPath } from './returnPath';

/**
 * What goes from one sign-in screen to the next (in the page change, nowhere else): where the
 * person was going and the address they typed. Never a password.
 */
export type SignInStep = {
  returnTo: string;
  email: string;
  /**
   * The server did not say whether the address has an account (asked too often, or older than that
   * question): the screens go on without knowing, each with a way to the other one.
   */
  unsure?: boolean;
  /** A server from before codes in e-mails: the screens do not offer them. */
  noCodes?: boolean;
};

/** A code that went to the address, kept in the history: reading the mail may reload the page. */
export type SentCode = {
  /** Without one it was a link (a server from before there were codes). */
  ticket?: string;
  sentAt: number;
  resendAfterSeconds: number;
};

/** The screen for the code: what it is for, and the other way in it offers. */
export type CodeStep = SignInStep & {
  code: SentCode;
  signUp: boolean;
  other?: 'password' | 'providers';
};

const record = (value: unknown) =>
  (typeof value === 'object' && value !== null ? value : {}) as Record<
    string,
    unknown
  >;

/** What the screen was opened with; `?returnTo=` comes from a provider's way back. */
export function readStep(location: Location): SignInStep {
  const state = record(location.state);
  return {
    returnTo:
      accountReturnPath(state.returnTo) ??
      accountReturnPath(new URLSearchParams(location.search).get('returnTo')) ??
      '/lobbies',
    email: typeof state.email === 'string' ? state.email : '',
    ...(state.unsure === true && { unsure: true }),
    ...(state.noCodes === true && { noCodes: true }),
  };
}

export function readCodeStep(location: Location): CodeStep | null {
  const state = record(location.state);
  const code = record(state.code);
  const step = readStep(location);
  if (
    !step.email ||
    typeof code.sentAt !== 'number' ||
    typeof code.resendAfterSeconds !== 'number'
  )
    return null;
  return {
    ...step,
    code: {
      ...(typeof code.ticket === 'string' && { ticket: code.ticket }),
      sentAt: code.sentAt,
      resendAfterSeconds: code.resendAfterSeconds,
    },
    signUp: state.signUp === true,
    ...((state.other === 'password' || state.other === 'providers') && {
      other: state.other,
    }),
  };
}

/** The address last typed, for the browser's Back (this page's memory only). */
let typed = '';
/**
 * The last code sent from this page to each address, and what it was asked for: only the newest
 * may be entered again after going back.
 */
const sent = new Map<string, { what: string; code: SentCode }>();
const CODE_WORKS_MS = 10 * 60_000;

export const lastTyped = () => typed;
export function rememberTyped(address: string) {
  typed = address;
}

/** Signed in (and in tests): nothing of it stays. */
export function forgetSteps() {
  typed = '';
  sent.clear();
}

const mailbox = (email: string) => email.trim().toLowerCase();

/** Tells one password from another without keeping it (nor anything it could be read from). */
function mark(text: string) {
  let hash = 0x811c9dc5;
  for (const char of text)
    hash = Math.imul(hash ^ char.codePointAt(0)!, 0x01000193);
  return (hash >>> 0).toString(36);
}

/** What a code is for: signing in, or a new account with this password (or without one). */
export type CodePurpose = 'sign-in' | { signUp: string | null };

function purpose(what: CodePurpose) {
  if (what === 'sign-in') return what;
  return what.signUp === null ? 'sign-up' : `sign-up ${mark(what.signUp)}`;
}

/** "Wyślij ponownie": from now on this one is the code to enter, also after going back and on. */
export function newerCode(email: string, code: SentCode) {
  const last = sent.get(mailbox(email));
  if (last) last.code = code;
}

/**
 * Asks for a code. Asked for the very same thing again within a minute (back, and forward once
 * more), the server sends nothing new: the code already on its way is the one to enter.
 */
export async function requestCode(
  email: string,
  what: CodePurpose,
  ask: () => Promise<Omit<CodeSent, 'ticket'> & { ticket?: string }>,
): Promise<SentCode> {
  const key = mailbox(email);
  try {
    const { ticket, resendAfterSeconds } = await ask();
    const code = {
      ...(ticket !== undefined && { ticket }),
      sentAt: Date.now(),
      resendAfterSeconds,
    };
    sent.set(key, { what: purpose(what), code });
    return code;
  } catch (failure) {
    const before = sent.get(key);
    if (
      before?.what === purpose(what) &&
      failure instanceof ApiError &&
      failure.code === 'EMAIL_SENT_RECENTLY' &&
      Date.now() - before.code.sentAt < CODE_WORKS_MS
    )
      return before.code;
    throw failure;
  }
}
