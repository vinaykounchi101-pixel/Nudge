export const APP_NAME = "Nudge";
export const DEFAULT_LOCAL_USER_ID = "local-user";

/**
 * Server-side user identity resolver.
 * Returns a constant local user ID during single-user development.
 * Production auth will replace this implementation without changing services.
 */
export function getCurrentUserId(): string {
  return DEFAULT_LOCAL_USER_ID;
}
