export type AuthFieldErrors = Partial<Record<'name' | 'email' | 'password', string>>;

const emailLocalPattern = /^[\p{L}\p{N}!#$%&'*+/=?^_`{|}~.-]+$/u;
const emailDomainLabelPattern = /^[\p{L}\p{N}](?:[\p{L}\p{M}\p{N}-]*[\p{L}\p{M}\p{N}])?$/u;
const namePattern = /^[\p{L}\p{M}](?:[\p{L}\p{M} .'-]*[\p{L}\p{M}])?$/u;

function isValidEmail(email: string): boolean {
  const value = email.trim();
  const emailBytes = new TextEncoder().encode(value).length;
  if (!value || emailBytes > 254 || /\s/u.test(value)) return false;

  const atIndex = value.indexOf('@');
  if (atIndex <= 0 || atIndex !== value.lastIndexOf('@')) return false;

  const localPart = value.slice(0, atIndex);
  const domain = value.slice(atIndex + 1);
  const localBytes = new TextEncoder().encode(localPart).length;
  if (localBytes > 64 || localPart.startsWith('.') || localPart.endsWith('.') || localPart.includes('..')) return false;
  if (!emailLocalPattern.test(localPart) || domain.length > 253) return false;

  const labels = domain.split('.');
  return labels.length > 1 && labels.every((label) => {
    return new TextEncoder().encode(label).length <= 63 && emailDomainLabelPattern.test(label);
  });
}

function validateRegistrationPassword(password: string): string | undefined {
  if (!password) return 'Please enter your password.';
  if (Array.from(password).length < 10) return 'Use at least 10 characters.';
  if (new TextEncoder().encode(password).length > 72) return 'Passwords must be no more than 72 UTF-8 bytes.';
  if (!/\p{L}/u.test(password) || !/\p{N}/u.test(password) || !/[^\p{L}\p{N}\s]/u.test(password)) {
    return 'Include at least one letter, one number, and one symbol.';
  }
  return undefined;
}

export function validateLogin(email: string, password: string): AuthFieldErrors {
  const errors: AuthFieldErrors = {};
  if (!email.trim()) errors.email = 'Please enter your email address.';
  else if (!isValidEmail(email)) errors.email = 'That email address does not look right.';
  if (!password) errors.password = 'Please enter your password.';
  return errors;
}

export function validateRegister(name: string, email: string, password: string): AuthFieldErrors {
  const errors: AuthFieldErrors = {};
  const normalizedName = name.trim().normalize('NFC');
  if (!normalizedName) errors.name = 'Please tell us your name.';
  else if (Array.from(normalizedName).length > 40 || !namePattern.test(normalizedName)) {
    errors.name = 'Use 1–40 letters; spaces, apostrophes, periods, and hyphens are allowed.';
  }

  if (!email.trim()) errors.email = 'Please enter your email address.';
  else if (!isValidEmail(email)) errors.email = 'That email address does not look right.';

  const passwordError = validateRegistrationPassword(password);
  if (passwordError) errors.password = passwordError;
  return errors;
}
