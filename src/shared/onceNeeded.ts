/**
 * Something made when it is first asked for, and kept. The browser's formats of numbers and dates in
 * Polish take it several milliseconds: made as the site opens, they would hold back its first picture.
 */
export function onceNeeded<T>(make: () => T) {
  let made: T | undefined;
  return () => (made ??= make());
}
