import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  recordSecurityEvent,
  getSecurityAuditLog,
  clearSecurityAuditLog,
  installSecurityAuditGlobal,
  AUDIT_LOG_MAX_ENTRIES,
  AUDIT_LOG_STORAGE_KEY,
} from '../utils/securityAudit';

describe('securityAudit', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    // Remove the devtools global between tests.
    delete (window as unknown as { __martSecurityAudit?: unknown }).__martSecurityAudit;
  });

  it('records a single event with a timestamp and type', () => {
    recordSecurityEvent('storage.envelope_rejected', { key: 'foo' });
    const log = getSecurityAuditLog();
    expect(log).toHaveLength(1);
    expect(log[0].type).toBe('storage.envelope_rejected');
    expect(log[0].detail).toEqual({ key: 'foo' });
    expect(typeof log[0].timestamp).toBe('string');
    // ISO-8601-ish.
    expect(log[0].timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('appends multiple events in order', () => {
    recordSecurityEvent('deck.schema_invalid', { deckId: 'a' });
    recordSecurityEvent('deck.manifest_invalid', { reason: 'duplicate_ids' });
    const log = getSecurityAuditLog();
    expect(log.map((e) => e.type)).toEqual([
      'deck.schema_invalid',
      'deck.manifest_invalid',
    ]);
  });

  it('caps the log at AUDIT_LOG_MAX_ENTRIES, dropping the oldest', () => {
    for (let i = 0; i < AUDIT_LOG_MAX_ENTRIES + 10; i++) {
      recordSecurityEvent('storage.parse_error', { key: `k${i}` });
    }
    const log = getSecurityAuditLog();
    expect(log).toHaveLength(AUDIT_LOG_MAX_ENTRIES);
    // Oldest 10 dropped, so first remaining entry is k10.
    expect(log[0].detail).toEqual({ key: 'k10' });
    expect(log[log.length - 1].detail).toEqual({
      key: `k${AUDIT_LOG_MAX_ENTRIES + 10 - 1}`,
    });
  });

  it('clears the log on demand', () => {
    recordSecurityEvent('storage.envelope_rejected', { key: 'x' });
    expect(getSecurityAuditLog()).toHaveLength(1);
    clearSecurityAuditLog();
    expect(getSecurityAuditLog()).toHaveLength(0);
  });

  it('omits the detail field when none is provided', () => {
    recordSecurityEvent('asset.url_rejected');
    const [entry] = getSecurityAuditLog();
    expect(entry).not.toHaveProperty('detail');
  });

  it('never throws even if localStorage is unavailable', () => {
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    expect(() => recordSecurityEvent('storage.parse_error', { key: 'x' })).not.toThrow();
    setSpy.mockRestore();
  });

  it('persists entries under the documented localStorage key, wrapped in the envelope', () => {
    recordSecurityEvent('storage.envelope_rejected', { key: 'foo' });
    const raw = JSON.parse(localStorage.getItem(AUDIT_LOG_STORAGE_KEY)!);
    expect(raw).toHaveProperty('v');
    expect(raw).toHaveProperty('data');
    expect(Array.isArray(raw.data)).toBe(true);
  });

  it('installSecurityAuditGlobal exposes a window.__martSecurityAudit() accessor', () => {
    installSecurityAuditGlobal();
    recordSecurityEvent('deck.id_rejected', { reason: 'pattern_mismatch' });
    const accessor = (window as unknown as {
      __martSecurityAudit?: () => unknown[];
    }).__martSecurityAudit;
    expect(typeof accessor).toBe('function');
    expect(accessor!()).toHaveLength(1);
  });

  it('installSecurityAuditGlobal is idempotent', () => {
    installSecurityAuditGlobal();
    const first = (window as unknown as { __martSecurityAudit?: unknown }).__martSecurityAudit;
    installSecurityAuditGlobal();
    const second = (window as unknown as { __martSecurityAudit?: unknown }).__martSecurityAudit;
    expect(first).toBe(second);
  });
});
