import { beforeEach, describe, expect, it } from 'vitest';
import {
  authenticate,
  changePassword,
  createUser,
  AuthError,
  findUserByUsername,
} from '../auth/userRepository';
import { hashPassword, verifyPassword } from '../auth/crypto';
import {
  __resetScopeForTests,
  GUEST_SCOPE,
  getScope,
  scopedKey,
  setScope,
} from '../auth/scope';
import { __resetDbForTests } from '../db/database';
import {
  getAllProgress,
  getSettings,
  saveAllProgress,
  saveSettings,
} from '../db/repository';

describe('auth/crypto', () => {
  it('hashes and verifies a password with PBKDF2', async () => {
    const hash = await hashPassword('correct horse battery staple');
    expect(hash.algo).toBe('PBKDF2-SHA256');
    expect(hash.iterations).toBeGreaterThanOrEqual(100_000);
    expect(typeof hash.salt).toBe('string');
    expect(typeof hash.hash).toBe('string');

    expect(await verifyPassword('correct horse battery staple', hash)).toBe(true);
    expect(await verifyPassword('wrong', hash)).toBe(false);
  });

  it('produces a different hash for the same password each time (per-user salt)', async () => {
    const a = await hashPassword('password123');
    const b = await hashPassword('password123');
    expect(a.salt).not.toBe(b.salt);
    expect(a.hash).not.toBe(b.hash);
  });
});

describe('auth/scope', () => {
  beforeEach(() => {
    __resetScopeForTests();
  });

  it('defaults to guest and leaves keys unprefixed for backwards compat', () => {
    expect(getScope()).toBe(GUEST_SCOPE);
    expect(scopedKey('linguaplay_progress')).toBe('linguaplay_progress');
  });

  it('suffixes keys for authenticated scopes', () => {
    setScope('user-123');
    expect(scopedKey('linguaplay_progress')).toBe('linguaplay_progress::user-123');
  });
});

describe('auth/userRepository', () => {
  beforeEach(async () => {
    __resetScopeForTests();
    await __resetDbForTests();
  });

  it('creates a user and rejects duplicate usernames', async () => {
    const user = await createUser({ username: 'Alice', password: 'hunter2pass' });
    expect(user.username).toBe('alice');
    expect(user.displayName).toBe('Alice');

    await expect(
      createUser({ username: 'alice', password: 'differentpass' }),
    ).rejects.toMatchObject({ code: 'USERNAME_TAKEN' });
  });

  it('rejects too-short passwords and invalid usernames', async () => {
    await expect(
      createUser({ username: 'ok', password: 'longenoughpw' }),
    ).rejects.toBeInstanceOf(AuthError);
    await expect(
      createUser({ username: 'okname', password: 'short' }),
    ).rejects.toMatchObject({ code: 'PASSWORD_TOO_SHORT' });
  });

  it('authenticates with the correct password and rejects wrong ones', async () => {
    await createUser({ username: 'bob', password: 'secretpass1' });
    const signedIn = await authenticate({ username: 'BOB', password: 'secretpass1' });
    expect(signedIn.username).toBe('bob');

    await expect(
      authenticate({ username: 'bob', password: 'WRONG' }),
    ).rejects.toMatchObject({ code: 'PASSWORD_INCORRECT' });
    await expect(
      authenticate({ username: 'nobody', password: 'whatever' }),
    ).rejects.toMatchObject({ code: 'PASSWORD_INCORRECT' });
  });

  it('changes password and re-authenticates with the new one', async () => {
    const u = await createUser({ username: 'carol', password: 'startpass1' });
    await changePassword(u.id, 'startpass1', 'newpass456');
    await expect(
      authenticate({ username: 'carol', password: 'startpass1' }),
    ).rejects.toMatchObject({ code: 'PASSWORD_INCORRECT' });
    const reAuth = await authenticate({ username: 'carol', password: 'newpass456' });
    expect(reAuth.id).toBe(u.id);
  });

  it('does not allow looking up by username with the wrong case to fail', async () => {
    await createUser({ username: 'Dave', password: 'pwpwpwpwpw' });
    expect(await findUserByUsername('DAVE')).not.toBeNull();
    expect(await findUserByUsername('dave')).not.toBeNull();
  });

  it('makes the first user an admin and subsequent users regular users', async () => {
    const first = await createUser({ username: 'one', password: 'firstpass1' });
    const second = await createUser({ username: 'two', password: 'secondpass2' });
    expect(first.role).toBe('admin');
    expect(second.role).toBe('user');
  });
});

describe('per-scope storage isolation', () => {
  beforeEach(async () => {
    __resetScopeForTests();
    localStorage.clear();
    await __resetDbForTests();
  });

  it('keeps progress and settings separated between two user scopes', async () => {
    // User A
    setScope('user-A');
    await saveAllProgress({
      spanish: {
        masteredCards: ['a1', 'a2'],
        reviewCards: [],
        lastPlayedDate: 1,
        totalSessions: 1,
        highScore: 100,
        streaks: {},
      },
    });
    await saveSettings({ roundTimeSeconds: 45, numCards: 10, difficultyMultiplier: 2 });

    // User B
    setScope('user-B');
    expect(await getAllProgress()).toEqual({});
    expect(await getSettings()).toBeNull();

    await saveAllProgress({
      spanish: {
        masteredCards: ['b1'],
        reviewCards: ['b2'],
        lastPlayedDate: 2,
        totalSessions: 1,
        highScore: 50,
        streaks: {},
      },
    });
    await saveSettings({ roundTimeSeconds: 20, numCards: 5, difficultyMultiplier: 1 });

    // Back to A: their data is untouched.
    setScope('user-A');
    const aProgress = await getAllProgress();
    expect(aProgress.spanish.highScore).toBe(100);
    expect(aProgress.spanish.masteredCards).toEqual(['a1', 'a2']);
    expect(await getSettings()).toEqual({
      roundTimeSeconds: 45,
      numCards: 10,
      difficultyMultiplier: 2,
    });

    // And B's row still exists under their scope.
    setScope('user-B');
    expect((await getAllProgress()).spanish.highScore).toBe(50);
  });

  it('leaves the guest scope unaffected when a user writes data', async () => {
    setScope(GUEST_SCOPE);
    await saveAllProgress({
      french: {
        masteredCards: ['g1'],
        reviewCards: [],
        lastPlayedDate: 0,
        totalSessions: 1,
        highScore: 10,
        streaks: {},
      },
    });

    setScope('user-X');
    await saveAllProgress({
      french: {
        masteredCards: ['x1'],
        reviewCards: [],
        lastPlayedDate: 0,
        totalSessions: 1,
        highScore: 99,
        streaks: {},
      },
    });

    setScope(GUEST_SCOPE);
    const guest = await getAllProgress();
    expect(guest.french.masteredCards).toEqual(['g1']);
    expect(guest.french.highScore).toBe(10);
  });
});
