import {
  ApiError,
  getJson,
  isRecord,
  postJson,
} from '../../../shared/api/http';

/** What the person edits; the university and student number come only from a verified address. */
export type ProfileDetails = {
  firstName: string;
  lastName: string;
};

/**
 * A university address Google or GitHub verified: its university (null for an unlisted .edu.pl)
 * and whether it is a student's. The student number read from it is the profile's studentNumber.
 */
export type Academic = {
  email: string;
  institution: string | null;
  student: boolean;
  verifiedAt: string;
};

export type UserProfile = {
  id: number;
  email: string;
  createdAt: string;
  firstName?: string | null;
  lastName?: string | null;
  studentNumber?: string | null;
  academic?: Academic | null;
  /** The person chose a password (accounts from Google or GitHub have none until they set one). */
  hasPassword?: boolean;
  /** How one can sign in now; missing from a server that does not say. */
  signInMethods?: string[];
};

function optionalText(value: unknown): string | null | undefined {
  if (value === undefined || value === null || typeof value === 'string')
    return value;
  throw new ApiError('INVALID_RESPONSE');
}

function readAcademic(data: unknown): Academic | null | undefined {
  if (data === undefined || data === null) return data;
  if (
    !isRecord(data) ||
    typeof data.email !== 'string' ||
    (data.institution !== null && typeof data.institution !== 'string') ||
    typeof data.student !== 'boolean' ||
    typeof data.verifiedAt !== 'string'
  )
    throw new ApiError('INVALID_RESPONSE');
  return {
    email: data.email,
    institution: data.institution,
    student: data.student,
    verifiedAt: data.verifiedAt,
  };
}

function readProfile(data: unknown): UserProfile {
  if (
    !isRecord(data) ||
    typeof data.id !== 'number' ||
    !Number.isSafeInteger(data.id) ||
    data.id <= 0 ||
    typeof data.email !== 'string' ||
    !data.email.trim() ||
    typeof data.createdAt !== 'string' ||
    !Number.isFinite(Date.parse(data.createdAt))
  ) {
    throw new ApiError('INVALID_RESPONSE');
  }
  return {
    id: data.id,
    email: data.email,
    createdAt: data.createdAt,
    firstName: optionalText(data.firstName),
    lastName: optionalText(data.lastName),
    studentNumber: optionalText(data.studentNumber),
    academic: readAcademic(data.academic),
    ...(typeof data.hasPassword === 'boolean' && {
      hasPassword: data.hasPassword,
    }),
    ...(Array.isArray(data.signInMethods) && {
      signInMethods: data.signInMethods.filter(
        (method) => typeof method === 'string',
      ),
    }),
  };
}

export async function getProfile(token: string, signal: AbortSignal) {
  return readProfile(await getJson('/users/me', token, signal));
}

export async function updateProfile(
  token: string,
  details: ProfileDetails,
  signal: AbortSignal,
) {
  const profile = readProfile(
    await postJson('/users/me', details, signal, undefined, token),
  );
  if (!profile.firstName || !profile.lastName)
    throw new ApiError('INVALID_RESPONSE');
  return profile;
}
