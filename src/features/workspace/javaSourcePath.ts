/** What to say of a .java path whose only fault is a letter or a space the server does not take. */
export function lettersProblem(path: string) {
  // Another sign in it (a backslash, brackets) is another matter: not to be blamed on letters.
  return path.endsWith('.java') &&
    /[^\w./-]/.test(path) &&
    /^[\w./\-\p{L}\p{M}\s]+$/u.test(path)
    ? 'W nazwach plików i katalogów nie używaj polskich znaków ani spacji: zamiast Samogłoski.java napisz Samogloski.java.'
    : undefined;
}

export function isJavaSourcePath(path: string) {
  return (
    path.length <= 240 &&
    path.endsWith('.java') &&
    path
      .split('/')
      .every(
        (part) =>
          /^[a-z\d_.-]+$/i.test(part) &&
          !part.endsWith('.') &&
          !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part),
      )
  );
}
