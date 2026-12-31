/**
 * The profile: four categories, each a page of its own beside the side navigation, and the
 * operations that get a screen of their own (the sign-in screens' frame, no header).
 */
export const profilePaths = {
  personal: '/profile',
  account: '/profile/account',
  privacy: '/profile/privacy',
  tasks: '/profile/tasks',
  email: '/profile/account/email',
  password: '/profile/account/password',
  sessions: '/profile/account/sessions',
  deletion: '/profile/privacy/delete',
} as const;

/** The operations' screens (SiteShell shows them like the sign-in screens). */
export const profileOperationPattern =
  /^\/profile\/(?:account\/(?:email|password|sessions)|privacy\/delete)\/?$/i;

/** The categories drawn without the account panel's frame (the task editor keeps it). */
export function isProfileCategory(pathname: string) {
  return /^\/profile(?:\/(?:account|privacy|tasks))?\/?$/.test(pathname);
}
