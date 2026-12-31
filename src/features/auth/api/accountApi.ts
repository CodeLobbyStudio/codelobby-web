import {
  ApiError,
  getJson,
  isRecord,
  postJson,
  postSession,
} from '../../../shared/api/http';

/** The person managing the account: address, password, a copy of the data, deletion. */
export const accountApi = {
  /** A link goes to the new address; the account changes when it is opened. */
  async changeEmail(
    token: string,
    email: string,
    password: string | undefined,
    signal?: AbortSignal,
  ) {
    const data = await postJson(
      '/users/me/email',
      password === undefined ? { email } : { email, password },
      signal,
      undefined,
      token,
    );
    if (
      !isRecord(data) ||
      typeof data.email !== 'string' ||
      typeof data.resendAfterSeconds !== 'number'
    )
      throw new ApiError('INVALID_RESPONSE');
    return { email: data.email, resendAfterSeconds: data.resendAfterSeconds };
  },
  /** A new password: other devices are signed out, this one gets a new session (and token). */
  async changePassword(
    token: string,
    currentPassword: string,
    newPassword: string,
    signal?: AbortSignal,
  ) {
    const data = await postSession(
      '/auth/password/change',
      { currentPassword, newPassword },
      signal,
      token,
    );
    if (!isRecord(data) || typeof data.accessToken !== 'string')
      throw new ApiError('INVALID_RESPONSE');
    return data.accessToken;
  },
  /** Everything the account holds (the GDPR copy), as the server's JSON. */
  exportData(token: string, signal?: AbortSignal) {
    return getJson('/users/me/export', token, signal);
  },
  /** Deleting the account for good. */
  async deleteAccount(
    token: string,
    confirmEmail: string,
    password: string | undefined,
    signal?: AbortSignal,
  ) {
    await postJson(
      '/users/me/delete',
      password === undefined ? { confirmEmail } : { confirmEmail, password },
      signal,
      undefined,
      token,
    );
  },
};
