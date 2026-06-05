/**
 * Lightweight in-app security audit log.
 *
 * Records security-relevant events (envelope rejections, schema validation
 * failures, unexpected-shape payloads) to a bounded ring buffer kept in
 * memory and mirrored to `localStorage`. Lets a developer or auditor on a
 * single device see what the app has refused to process recently, without
 * sending anything off the device or standing up a backend.
 *
 * Design constraints:
 * - Same-origin only. Nothing here ever calls `fetch`.
 * - No PII. Callers should pass shape/type information, NOT user content.
 * - Bounded size. The buffer is capped at AUDIT_LOG_MAX_ENTRIES; oldest
 *   entries are dropped first. Stored under the existing versioned envelope
 *   so a malicious entry cannot be hand-crafted in localStorage and trusted.
 * - Failure to write the log is itself swallowed -- audit logging must
 *   never break the app it is auditing.
 *
 * To read the log from devtools:
 *
 *   window.__martSecurityAudit?.()
 */

import { readJson, writeJson } from './storage';
import { AUDIT_LOG_KEY } from '../lib/storageKeys';

export type SecurityAuditEventType =
  | 'storage.envelope_rejected'
  | 'storage.version_mismatch'
  | 'storage.parse_error'
  | 'deck.schema_invalid'
  | 'deck.manifest_invalid'
  | 'deck.id_rejected'
  | 'asset.url_rejected'
  | 'app.unhandled_error';

export interface SecurityAuditEntry {
  /** ISO-8601 UTC timestamp. */
  timestamp: string;
  type: SecurityAuditEventType;
  /**
   * Free-form structured detail. Callers are expected to pass shape /
   * classification information ONLY -- e.g. the offending storage key or
   * the deck id pattern that was rejected. Never the user's input value
   * verbatim and never anything that could carry secrets.
   */
  detail?: Record<string, string | number | boolean | null>;
}

// Back-compat re-export so existing imports keep working.
export const AUDIT_LOG_STORAGE_KEY = AUDIT_LOG_KEY;
export const AUDIT_LOG_MAX_ENTRIES = 50;

function readLog(): SecurityAuditEntry[] {
  return readJson<SecurityAuditEntry[]>(AUDIT_LOG_STORAGE_KEY, [], 'security audit');
}

function writeLog(entries: SecurityAuditEntry[]): void {
  writeJson(AUDIT_LOG_STORAGE_KEY, entries, 'security audit');
}

export function recordSecurityEvent(
  type: SecurityAuditEventType,
  detail?: SecurityAuditEntry['detail']
): void {
  try {
    const entry: SecurityAuditEntry = {
      timestamp: new Date().toISOString(),
      type,
      ...(detail ? { detail } : {}),
    };
    const next = [...readLog(), entry].slice(-AUDIT_LOG_MAX_ENTRIES);
    writeLog(next);
  } catch {
    // Audit logging is best-effort. Never let it propagate.
  }
}

export function getSecurityAuditLog(): SecurityAuditEntry[] {
  return readLog();
}

export function clearSecurityAuditLog(): void {
  writeLog([]);
}

/**
 * Expose a read-only accessor under `window.__martSecurityAudit` so an
 * operator can pull the log from the devtools console without importing
 * any module. Safe to call multiple times; idempotent.
 */
export function installSecurityAuditGlobal(): void {
  if (typeof window === 'undefined') {
    return;
  }
  const w = window as typeof window & {
    __martSecurityAudit?: () => SecurityAuditEntry[];
  };
  if (!w.__martSecurityAudit) {
    w.__martSecurityAudit = () => getSecurityAuditLog();
  }
}
