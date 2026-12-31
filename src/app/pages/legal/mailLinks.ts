/** Where „Napisz” can open a new message: a web mailbox in a new tab, or the device's mail app. */
export const mailApps = [
  { key: 'gmail', label: 'Gmail', note: 'W przeglądarce' },
  { key: 'outlook', label: 'Outlook', note: 'W przeglądarce' },
  { key: 'app', label: 'Aplikacja pocztowa', note: 'Na tym urządzeniu' },
] as const;

export type MailApp = (typeof mailApps)[number]['key'];

/**
 * A new message to `to` with `subject` filled in.
 * - Gmail: its compose view in the account the browser is signed in to (no /u/N or authuser, so no
 *   account is forced), without fs=1, which would force the full-screen editor. Signed out, Google's
 *   sign-in keeps the recipient and subject and opens the message after it.
 * - Outlook on the web: its compose deep link. Signed out, it goes to Microsoft's common sign-in,
 *   which takes work and school accounts as well as personal ones.
 * - The device's mail app (or whatever the browser hands mailto: links to): a mailto: link.
 */
export function composeLink(app: MailApp, to: string, subject: string) {
  const query = (fields: Record<string, string>) =>
    new URLSearchParams(fields).toString().replaceAll('+', '%20');
  switch (app) {
    case 'gmail':
      return `https://mail.google.com/mail/?${query({ view: 'cm', to, su: subject })}`;
    case 'outlook':
      return `https://outlook.office.com/mail/deeplink/compose?${query({ to, subject })}`;
    case 'app':
      return `mailto:${to}?${query({ subject })}`;
  }
}
