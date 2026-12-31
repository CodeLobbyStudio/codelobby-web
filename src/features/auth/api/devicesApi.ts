import {
  ApiError,
  deleteJson,
  getJson,
  isRecord,
} from '../../../shared/api/http';
import { session } from '../session';

/** Somewhere the person is signed in: a browser, as the server named it when they signed in there. */
export type Device = {
  id: number;
  /** "Chrome, Windows"; null for what the server could not name. */
  device: string | null;
  lastUsedAt: string;
  current: boolean;
};

function readDevice(data: unknown): Device {
  if (
    !isRecord(data) ||
    typeof data.id !== 'number' ||
    (data.device != null && typeof data.device !== 'string') ||
    typeof data.lastUsedAt !== 'string' ||
    !Number.isFinite(Date.parse(data.lastUsedAt)) ||
    typeof data.current !== 'boolean'
  )
    throw new ApiError('INVALID_RESPONSE');
  return {
    id: data.id,
    device: data.device ?? null,
    lastUsedAt: data.lastUsedAt,
    current: data.current,
  };
}

async function token() {
  const fresh = await session.freshToken();
  if (!fresh) throw new ApiError('SESSION_REJECTED', 401);
  return fresh;
}

/** With the session cookie: it alone tells which of them is asking. */
export const devicesApi = {
  async list(signal: AbortSignal) {
    const data = await getJson(
      '/auth/sessions',
      await token(),
      signal,
      'same-origin',
    );
    if (!Array.isArray(data)) throw new ApiError('INVALID_RESPONSE');
    return data.map(readDevice);
  },
  async signOut(id: number, signal: AbortSignal) {
    await deleteJson(
      `/auth/sessions/${id}`,
      await token(),
      signal,
      'same-origin',
    );
    return true;
  },
};
