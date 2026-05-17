/**
 * Generic helpers for reading and writing JSON values to `localStorage`
 * with consistent error handling. Both functions log a warning and fall
 * back to a default rather than throwing, matching the existing behavior
 * spread across the app.
 */

export function readJson<T>(key: string, fallback: T, label?: string): T {
  try {
    const stored = window.localStorage.getItem(key);
    return stored ? (JSON.parse(stored) as T) : fallback;
  } catch (error) {
    console.warn(`Failed to load ${label ?? key}:`, error);
    return fallback;
  }
}

export function writeJson<T>(key: string, value: T, label?: string): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Failed to save ${label ?? key}:`, error);
  }
}

export function removeKey(key: string, label?: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch (error) {
    console.warn(`Failed to remove ${label ?? key}:`, error);
  }
}
