/**
 * Password hashing for local-only MART accounts.
 *
 * MART has no backend, so credentials never leave the device -- but they
 * still sit in IndexedDB next to other site data and must not be stored
 * as plaintext (a shared browser profile, an unrelated XSS, or a stolen
 * device should not yield usable passwords).
 *
 * We use PBKDF2-HMAC-SHA-256 via the Web Crypto API:
 *  - 600,000 iterations (OWASP 2023 floor for PBKDF2-SHA-256).
 *  - 16-byte random salt per user (CSPRNG).
 *  - 32-byte derived key.
 *  - Constant-time comparison on verify to defeat timing oracles.
 *
 * The derived key, salt, iteration count, and algorithm name are stored
 * together so the parameters can be bumped without breaking existing
 * users (verify uses the params recorded on the row, then we can opt to
 * rehash on next successful login).
 */

const ITERATIONS = 600_000;
const SALT_BYTES = 16;
const KEY_BYTES = 32;
const ALGORITHM = 'PBKDF2-SHA256';

export interface PasswordHash {
  algo: typeof ALGORITHM;
  iterations: number;
  /** base64-encoded salt. */
  salt: string;
  /** base64-encoded derived key. */
  hash: string;
}

function getCrypto(): Crypto {
  // Guard against tree-shaking edge cases or non-browser usage. Web Crypto
  // is required in jsdom too (vitest provides it).
  if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.subtle) {
    throw new Error('Web Crypto API unavailable; cannot hash passwords');
  }
  return globalThis.crypto;
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function derive(
  password: string,
  salt: Uint8Array,
  iterations: number,
  keyBytes: number,
): Promise<Uint8Array> {
  const enc = new TextEncoder();
  const baseKey = await getCrypto().subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await getCrypto().subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      // structuredClone on some browsers chokes on a Uint8Array view of a
      // SharedArrayBuffer; always pass a fresh ArrayBuffer.
      salt: salt.slice().buffer as ArrayBuffer,
      iterations,
    },
    baseKey,
    keyBytes * 8,
  );
  return new Uint8Array(bits);
}

export async function hashPassword(password: string): Promise<PasswordHash> {
  if (typeof password !== 'string' || password.length === 0) {
    throw new Error('Password must be a non-empty string');
  }
  const salt = new Uint8Array(SALT_BYTES);
  getCrypto().getRandomValues(salt);
  const hash = await derive(password, salt, ITERATIONS, KEY_BYTES);
  return {
    algo: ALGORITHM,
    iterations: ITERATIONS,
    salt: toBase64(salt),
    hash: toBase64(hash),
  };
}

/** Constant-time byte comparison. */
function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export async function verifyPassword(
  password: string,
  stored: PasswordHash,
): Promise<boolean> {
  if (typeof password !== 'string' || password.length === 0) return false;
  if (!stored || stored.algo !== ALGORITHM) return false;
  try {
    const salt = fromBase64(stored.salt);
    const expected = fromBase64(stored.hash);
    const candidate = await derive(password, salt, stored.iterations, expected.length);
    return timingSafeEqual(candidate, expected);
  } catch {
    return false;
  }
}

/**
 * Generate a v4-shaped UUID using crypto.randomUUID when available, with a
 * Web-Crypto-backed fallback. Used for user ids -- never reuse this for
 * security tokens that require server-side rotation.
 */
export function generateUserId(): string {
  const c = getCrypto();
  if (typeof c.randomUUID === 'function') {
    return c.randomUUID();
  }
  const bytes = new Uint8Array(16);
  c.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
