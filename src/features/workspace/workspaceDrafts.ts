import type { WorkspaceFile } from '../lobby/lobbyApi';

export function readDrafts(
  key: string | undefined,
  files: WorkspaceFile[],
): Record<string, string> {
  if (!key) return {};
  try {
    const stored: unknown = JSON.parse(
      window.sessionStorage.getItem(key) ?? 'null',
    );
    if (!stored || typeof stored !== 'object' || Array.isArray(stored))
      return {};
    const saved = stored as Record<string, unknown>;
    return Object.fromEntries(
      files.flatMap(({ path, role }) => {
        const content = saved[path];
        return role === 'EDITABLE' &&
          Object.hasOwn(saved, path) &&
          typeof content === 'string'
          ? [[path, content]]
          : [];
      }),
    );
  } catch {
    return {};
  }
}

export function writeDrafts(
  key: string | undefined,
  files: Record<string, string>,
) {
  if (!key) return;
  try {
    if (Object.keys(files).length)
      window.sessionStorage.setItem(key, JSON.stringify(files));
    else window.sessionStorage.removeItem(key);
  } catch {
    // The current editor keeps its in-memory draft when browser storage is full or unavailable.
  }
}

/**
 * The person's code that the server is not known to have: kept in this tab while a save fails or
 * waits, so that a page loaded again starts from it and nothing typed is lost.
 */
export type UnsavedCopy = {
  /** The server's version the code was written from. */
  revision: number;
  files: { path: string; content: string }[];
  /** Marks (textMark) of the texts sent whose answer never came: the server may have one of them. */
  sent: string[];
};

const unsavedKey = (key: string) => `${key}.unsaved`;

/** The copy left in this tab, when it is of the same files; undefined when there is none. */
export function readUnsaved(
  key: string | undefined,
  paths: readonly string[],
): UnsavedCopy | undefined {
  if (!key) return undefined;
  try {
    const copy = JSON.parse(
      window.sessionStorage.getItem(unsavedKey(key)) ?? 'null',
    ) as Partial<UnsavedCopy> | null;
    if (
      !copy ||
      typeof copy.revision !== 'number' ||
      !Array.isArray(copy.files) ||
      !Array.isArray(copy.sent) ||
      copy.files.length !== paths.length ||
      !copy.files.every(
        (file, index) =>
          file?.path === paths[index] && typeof file.content === 'string',
      )
    )
      return undefined;
    return copy as UnsavedCopy;
  } catch {
    return undefined;
  }
}

export function writeUnsaved(
  key: string | undefined,
  copy: UnsavedCopy | undefined,
) {
  if (!key) return;
  try {
    if (copy)
      window.sessionStorage.setItem(unsavedKey(key), JSON.stringify(copy));
    else window.sessionStorage.removeItem(unsavedKey(key));
  } catch {
    // Without storage the code is only in the open editor, as it is typed.
  }
}

/** A short mark of a text, to tell whether two are the same without keeping both (cyrb53). */
export function textMark(text: string) {
  let first = 0xdeadbeef;
  let second = 0x41c6ce57;
  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index);
    first = Math.imul(first ^ code, 2654435761);
    second = Math.imul(second ^ code, 1597334677);
  }
  first = Math.imul(first ^ (first >>> 16), 2246822507);
  first ^= Math.imul(second ^ (second >>> 13), 3266489909);
  second = Math.imul(second ^ (second >>> 16), 2246822507);
  second ^= Math.imul(first ^ (first >>> 13), 3266489909);
  const number = 4294967296 * (2097151 & second) + (first >>> 0);
  return `${text.length}:${number.toString(36)}`;
}
