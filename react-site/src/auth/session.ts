/**
 * Tab-scoped session storage for the currently signed-in user.
 *
 * Per the chosen session policy ("logout when tab/browser closes") this
 * uses `sessionStorage`, not `localStorage`, so a fresh tab starts as a
 * guest even if another tab still has an active session. The browser
 * clears sessionStorage on tab close automatically.
 */

const SESSION_KEY = 'mart.current_user_id';

export function getSessionUserId(): string | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    return raw && raw.length > 0 ? raw : null;
  } catch {
    return null;
  }
}

export function setSessionUserId(userId: string): void {
  try {
    if (typeof window === 'undefined') return;
    window.sessionStorage.setItem(SESSION_KEY, userId);
  } catch {
    // Best-effort -- a failure here means the user will simply be logged
    // out on tab reload, which is acceptable.
  }
}

export function clearSessionUserId(): void {
  try {
    if (typeof window === 'undefined') return;
    window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Best-effort.
  }
}
