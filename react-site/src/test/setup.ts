import '@testing-library/jest-dom/vitest';
// Polyfill IndexedDB for jsdom so Dexie-backed code paths work under
// vitest. fake-indexeddb is an in-memory implementation; individual
// tests that exercise the DB should call `__resetDbForTests()` in a
// `beforeEach` to start from a clean slate.
import 'fake-indexeddb/auto';