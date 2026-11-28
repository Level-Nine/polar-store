const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test((email ?? '').trim())
}
/**
 * Accept either a valid email or a username-like identifier.
 */
export function isValidIdentifier(identifier: string): boolean {
  if (!identifier) return false;
  const trimmed = identifier.trim();
  if (EMAIL_RE.test(trimmed)) return true;
  return /^[a-z0-9][a-z0-9_.-]*$/i.test(trimmed);
}

export interface PasswordIssue {
  code: string
  message: string
}

/** Password policy: ≥8 chars, at least one letter and one digit. */
export function passwordIssues(password: string): PasswordIssue[] {
  const issues: PasswordIssue[] = []
  if ((password ?? '').length < 8) issues.push({ code: 'too_short', message: 'Use at least 8 characters.' })
  if (!/[a-zA-Z]/.test(password ?? '')) issues.push({ code: 'no_letter', message: 'Include at least one letter.' })
  if (!/\d/.test(password ?? '')) issues.push({ code: 'no_digit', message: 'Include at least one number.' })
  return issues
}

export function isStrongPassword(password: string): boolean {
  return passwordIssues(password).length === 0
}

/** Strip control characters and trim (defense-in-depth for free-text fields). */
export function cleanText(value: unknown, maxLength = 500): string {
  return String(value ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, maxLength)
}
