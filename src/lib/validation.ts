// Shared auth-input validation. MUST match
// Backend/workers-api/src/lib/validation.ts character-for-character — the two
// regexes are duplicated on purpose so a diff across the two files catches any
// drift. Do not "improve" one side alone.

// Pragmatic email shape — not full RFC 5322. Rejects obvious garbage but does
// not try to model every legal edge case.
export const EMAIL_REGEX = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;

// >=1 lowercase, >=1 uppercase, >=1 digit, length 10-128. No symbol required
// (German keyboards make symbols painful + abandonment-prone). [\s\S] instead of
// . so newlines pasted by a password manager are allowed inside the body.
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[\s\S]{10,128}$/;

export interface PasswordChecks {
  length: boolean;
  upper: boolean;
  lower: boolean;
  digit: boolean;
}

/** Per-rule booleans so the AuthScreen can render a live checklist. */
export function passwordChecks(password: string): PasswordChecks {
  return {
    length: password.length >= 10 && password.length <= 128,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    digit: /\d/.test(password),
  };
}
