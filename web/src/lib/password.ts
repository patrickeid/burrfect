export interface PasswordRuleResult {
  valid: boolean;
  minLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumber: boolean;
  error?: string;
}

export function validatePasswordComplexity(
  password: string,
  locale: 'en' | 'fr' = 'en'
): PasswordRuleResult {
  const minLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const valid = minLength && hasUpper && hasLower && hasNumber;

  if (valid) {
    return { valid, minLength, hasUpper, hasLower, hasNumber };
  }

  const error =
    locale === 'fr'
      ? 'Le mot de passe doit contenir au moins 8 caractères, incluant une majuscule, une minuscule et un chiffre.'
      : 'Password must be at least 8 characters and include an uppercase letter, a lowercase letter, and a number.';

  return { valid, minLength, hasUpper, hasLower, hasNumber, error };
}
