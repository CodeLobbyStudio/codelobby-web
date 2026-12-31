/**
 * A loose shape check (the server decides): something, "@", a domain without spaces. Unusual but
 * valid addresses (a quoted local part, a domain without a dot) still go to the server.
 */
const EMAIL_SHAPE = /^[^@]+@[^@\s]+$/;

export function validateEmail(email: string, register = false) {
  const address = email.trim();
  if (!address) return 'Podaj adres e-mail.';
  if (!EMAIL_SHAPE.test(address)) return 'Podaj poprawny adres e-mail.';
  if (register && address.length > 230)
    return 'Adres e-mail może mieć maksymalnie 230 znaków.';
  return undefined;
}

export function validatePassword(password: string, register: boolean) {
  if (!password.trim()) return 'Podaj hasło.';
  if (register && password.length < 8)
    return 'Hasło musi mieć co najmniej 8 znaków.';
  if (
    register &&
    (password.length > 72 || new TextEncoder().encode(password).length > 72)
  )
    return 'Hasło jest za długie. Użyj najwyżej 72 znaków, a z polskimi literami lub emoji mniej.';
  return undefined;
}

export function validateCredentials(
  email: string,
  password: string,
  register: boolean,
) {
  const errors: { email?: string; password?: string } = {};
  const emailProblem = validateEmail(email, register);
  if (emailProblem) errors.email = emailProblem;
  const passwordProblem = validatePassword(password, register);
  if (passwordProblem) errors.password = passwordProblem;
  return errors;
}
