type Translate = (key: string) => string;

function extractAuthCode(error: unknown): string | null {
  if (!error || typeof error !== 'object') return null;
  const code = (error as { code?: string }).code;
  if (typeof code === 'string' && code.startsWith('auth/')) {
    return code;
  }
  const message = (error as { message?: string }).message || '';
  const match = message.match(/auth\/[a-z0-9-]+/i);
  return match ? match[0].toLowerCase() : null;
}

const AUTH_ERROR_KEYS: Record<string, string> = {
  'auth/invalid-credential': 'auth.errorInvalidCredential',
  'auth/wrong-password': 'auth.errorInvalidCredential',
  'auth/user-not-found': 'auth.errorInvalidCredential',
  'auth/invalid-email': 'auth.errorInvalidEmail',
  'auth/user-disabled': 'auth.errorUserDisabled',
  'auth/too-many-requests': 'auth.errorTooManyRequests',
  'auth/network-request-failed': 'auth.errorNetwork',
  'auth/email-already-in-use': 'auth.errorEmailInUse',
  'auth/weak-password': 'auth.errorWeakPassword',
  'auth/operation-not-allowed': 'auth.errorNotAllowed',
  'auth/invalid-api-key': 'auth.errorConfig',
  'auth/configuration-not-found': 'auth.errorConfig',
};

/**
 * Maps Firebase Auth errors to localized, non-branded user messages.
 */
export function getAuthErrorMessage(
  error: unknown,
  t: Translate,
  fallbackKey = 'auth.errorLogin'
): string {
  const code = extractAuthCode(error);
  if (code && AUTH_ERROR_KEYS[code]) {
    return t(AUTH_ERROR_KEYS[code]);
  }
  return t(fallbackKey);
}
