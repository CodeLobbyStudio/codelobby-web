import {
  ApiError,
  isRecord,
  postJson,
  postSession,
} from '../../../shared/api/http';

export type RegisterRequest = {
  email: string;
  /** Left out: an account that signs in with codes from e-mails. */
  password?: string;
  /** Where to go after confirming the address (a path in the app). */
  returnTo?: string;
  /** The screen said that going on accepts the terms. */
  acceptTerms?: boolean;
};
export type LoginRequest = { email: string; password: string };
/** A six-digit code went to the address; it works only together with this page's ticket. */
export type CodeSent = { ticket: string; resendAfterSeconds: number };
/**
 * Registered, not usable yet: a code to confirm the address went to it. A server from before there
 * were codes sends a link instead, and gives no ticket.
 */
export type RegisterResponse = {
  email: string;
  resendAfterSeconds: number;
  ticket?: string;
};
/** What comes after the address: its password, an account without one, or a new account. */
export type AfterEmail = 'PASSWORD' | 'NO_PASSWORD' | 'SIGN_UP';
export type LoginResponse = { accessToken: string; tokenType: 'Bearer' };
/** A link from an e-mail worked: the session and where the person was going. */
export type EmailLinkResponse = LoginResponse & { returnTo: string | null };

function accessToken(data: unknown): LoginResponse {
  if (
    !isRecord(data) ||
    typeof data.accessToken !== 'string' ||
    !data.accessToken.trim() ||
    data.tokenType !== 'Bearer'
  )
    throw new ApiError('INVALID_RESPONSE');
  return { accessToken: data.accessToken, tokenType: 'Bearer' };
}

function emailLink(data: unknown): EmailLinkResponse {
  const session = accessToken(data);
  const returnTo = isRecord(data) ? data.returnTo : undefined;
  if (
    returnTo !== undefined &&
    returnTo !== null &&
    typeof returnTo !== 'string'
  )
    throw new ApiError('INVALID_RESPONSE');
  return { ...session, returnTo: returnTo ?? null };
}

function resendAfter(data: unknown) {
  if (
    !isRecord(data) ||
    typeof data.resendAfterSeconds !== 'number' ||
    data.resendAfterSeconds < 0
  )
    throw new ApiError('INVALID_RESPONSE');
  return data.resendAfterSeconds;
}

function codeSent(data: unknown): CodeSent {
  if (!isRecord(data) || typeof data.ticket !== 'string' || !data.ticket)
    throw new ApiError('INVALID_RESPONSE');
  return { ticket: data.ticket, resendAfterSeconds: resendAfter(data) };
}

export const authApi = {
  /** The first screen: the address was typed, what comes next? */
  async start(email: string, signal?: AbortSignal): Promise<AfterEmail> {
    const data = await postJson('/auth/email/start', { email }, signal);
    const next = isRecord(data) ? data.next : undefined;
    if (next !== 'PASSWORD' && next !== 'NO_PASSWORD' && next !== 'SIGN_UP')
      throw new ApiError('INVALID_RESPONSE');
    return next;
  },
  /** A code to sign in with instead of the password. */
  async sendCode(email: string, signal?: AbortSignal): Promise<CodeSent> {
    return codeSent(await postJson('/auth/email/code', { email }, signal));
  },
  /** "Wyślij ponownie": another code in place of the one that went with this ticket. */
  async sendCodeAgain(ticket: string, signal?: AbortSignal): Promise<CodeSent> {
    return codeSent(
      await postJson('/auth/email/code/resend', { ticket }, signal),
    );
  },
  /** The code from the e-mail: confirms the address and signs in. */
  async enterCode(
    ticket: string,
    code: string,
    signal?: AbortSignal,
  ): Promise<EmailLinkResponse> {
    return emailLink(
      await postSession('/auth/email/code/verify', { ticket, code }, signal),
    );
  },
  /** Registers (or, for an unconfirmed address, sends a new code with this password). */
  async register(
    request: RegisterRequest,
    signal?: AbortSignal,
  ): Promise<RegisterResponse> {
    const data = await postJson('/auth/register', request, signal);
    if (!isRecord(data) || typeof data.email !== 'string')
      throw new ApiError('INVALID_RESPONSE');
    return {
      email: data.email,
      resendAfterSeconds: resendAfter(data),
      ...(typeof data.ticket === 'string' && { ticket: data.ticket }),
    };
  },
  async login(
    request: LoginRequest,
    signal?: AbortSignal,
  ): Promise<LoginResponse> {
    return accessToken(await postSession('/auth/login', request, signal));
  },
  /** Trades the one-time code a provider sign-in came back with for the app's session token. */
  async providerSession(
    provider: string,
    code: string,
    signal?: AbortSignal,
  ): Promise<LoginResponse> {
    return accessToken(
      await postSession(`/auth/${provider}/session`, { code }, signal),
    );
  },
  /** The link from an e-mail (a new address of the account): confirms it and signs in. */
  async verifyEmail(
    token: string,
    signal?: AbortSignal,
  ): Promise<EmailLinkResponse> {
    return emailLink(
      await postSession('/auth/email/verify', { token }, signal),
    );
  },
  /** "Nie pamiętasz hasła?": the same answer whether the address has an account or not. */
  async forgotPassword(
    email: string,
    signal?: AbortSignal,
    /** Where the person was going: the link remembers it, on whatever device it is opened. */
    returnTo?: string,
  ) {
    return {
      resendAfterSeconds: resendAfter(
        await postJson(
          '/auth/password/forgot',
          { email, ...(returnTo && { returnTo }) },
          signal,
        ),
      ),
    };
  },
  /** The password link with the new password: sets it and signs in. */
  async resetPassword(
    token: string,
    password: string,
    signal?: AbortSignal,
  ): Promise<EmailLinkResponse> {
    return emailLink(
      await postSession('/auth/password/reset', { token, password }, signal),
    );
  },
};
