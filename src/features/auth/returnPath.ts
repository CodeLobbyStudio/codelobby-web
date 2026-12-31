export function accountReturnPath(value: unknown) {
  if (typeof value !== 'string') return undefined;
  // Whoever signs in is not met with "Usunąć konto?" at once, least of all another person.
  if (/^\/profile\/privacy\/delete\/?(?:\?|$)/.test(value))
    return '/profile/privacy';
  const accountRoute =
    /^\/(?:profile(?:\/(?:account(?:\/(?:email|password|sessions))?|privacy|tasks(?:\/(?:new|\d+))?))?|lobbies(?:\/(?:new|join|\d+(?:\/(?:tasks|submissions)\/\d+)?))?)\/?(?:\?[^#]*)?$/;
  const previewRoute =
    import.meta.env.DEV && ['/dev/tasks', '/dev/workspace'].includes(value);
  return accountRoute.test(value) || previewRoute ? value : undefined;
}
