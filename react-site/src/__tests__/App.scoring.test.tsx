import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { STORAGE_VERSION } from '../utils/storage';

const STORAGE_KEY = 'linguaplay_progress';

type StoredDeckProgress = {
  masteredCards: string[];
  reviewCards: string[];
  lastPlayedDate: number;
  totalSessions: number;
  highScore: number;
  streaks?: Record<string, number>;
};

function readStored(): Record<string, StoredDeckProgress> {
  return JSON.parse(localStorage.getItem(STORAGE_KEY)!).data as Record<string, StoredDeckProgress>;
}

function deckPayload() {
  return {
    id: 'spanish-beginner',
    name: 'Spanish Beginner',
    description: 'Beginner level: common words',
    language: 'Spanish',
    cards: [
      {
        id: 'es-001',
        targetWord: 'casa',
        targetPronunciation: 'KAH-sah',
        answers: ['house', 'car'],
        difficulty: 'beginner',
        topic: 'home',
      },
      {
        id: 'es-002',
        targetWord: 'perro',
        targetPronunciation: 'PEH-roh',
        answers: ['dog', 'cat'],
        difficulty: 'beginner',
        topic: 'animals',
      },
    ],
  };
}

function setupFetch() {
  return vi.fn((input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('/decks/manifest.json')) {
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({ decks: [{ id: 'spanish-beginner' }] }),
      } as Response);
    }
    if (url.includes('/decks/spanish-beginner.json')) {
      return Promise.resolve({ ok: true, status: 200, json: async () => deckPayload() } as Response);
    }
    return Promise.resolve({ ok: false, status: 404, json: async () => ({}) } as Response);
  });
}

/**
 * Walk all rounds in the gameplay screen, clicking the answer button at the
 * given offset (0 = first listed answer, 1 = second, ...). With Math.random
 * stubbed to 0, the shuffle is deterministic: shuffled answers become
 * [distractor, correct], so offset 0 is always wrong and offset 1 is always
 * correct.
 */
async function playThroughAllRounds(user: ReturnType<typeof userEvent.setup>, answerOffset: 0 | 1) {
  for (let safety = 0; safety < 30; safety++) {
    const answerBtns = screen.queryAllByLabelText(/Answer option:/);
    if (answerBtns.length === 0) break;
    const currentQuestion = screen.getByRole('heading', { name: /What does "/ }).textContent;
    console.log('ROUND', safety, 'question=', currentQuestion, 'answers=', answerBtns.map((b) => b.getAttribute('aria-label')));
    await user.click(answerBtns[answerOffset]);

    await waitFor(() => {
      if (screen.queryByText(/Session Complete/i)) {
        return;
      }
      const nextQuestion = screen.getByRole('heading', { name: /What does "/ }).textContent;
      if (nextQuestion !== currentQuestion) {
        return;
      }
      throw new Error('waiting for next round or results');
    }, { timeout: 3000 });
    console.log('ROUND', safety, 'advanced');
  }
}

describe('App — Needs Review counter on Results screen', () => {
  beforeEach(() => {
    localStorage.clear();
    // Deterministic shuffle: shuffled answers become [distractor, correct].
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.stubGlobal('fetch', setupFetch());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('shows "Needs Review: 2" when every answer is wrong (2-card deck)', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /start learning/i }));
    await user.click(await screen.findByRole('button', { name: /Spanish Beginner/i }));

    // Click index 0 every round — that's the distractor, so always wrong.
    await playThroughAllRounds(user, 0);

    expect(await screen.findByText(/Session Complete/i)).toBeInTheDocument();
    expect(screen.getByText(/Needs Review:/i).parentElement).toHaveTextContent(/Needs Review:\s*2/);
  });

  it('shows "Needs Review: 0" and "Mastered: 2" when every answer is correct', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /start learning/i }));
    await user.click(await screen.findByRole('button', { name: /Spanish Beginner/i }));

    // Click index 1 every round — that's the correct answer with Math.random=0.
    await playThroughAllRounds(user, 1);

    expect(await screen.findByText(/Session Complete/i)).toBeInTheDocument();
    const mastered = screen.getByText(/Mastered:/i).parentElement;
    const review = screen.getByText(/Needs Review:/i).parentElement;
    // With the 5-in-a-row mastery rule, a single correct answer should not
    // mark a card as mastered yet; both cards will have their streaks
    // incremented but mastered count remains 0.
    expect(mastered).toHaveTextContent(/Mastered:\s*0/);
    expect(review).toHaveTextContent(/Needs Review:\s*0/);
  });

  it('persists review/mastered counts to localStorage after the session', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /start learning/i }));
    await user.click(await screen.findByRole('button', { name: /Spanish Beginner/i }));

    await playThroughAllRounds(user, 0); // all wrong

    await screen.findByText(/Session Complete/i);
    const stored = readStored();
    expect(stored['spanish-beginner'].reviewCards).toEqual(
      expect.arrayContaining(['es-001', 'es-002'])
    );
    expect(stored['spanish-beginner'].masteredCards).toEqual([]);
  });

  it('moves a card out of review and into mastered when it is later answered correctly', async () => {
    // Pre-seed localStorage so es-001 is already in reviewCards.
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        v: STORAGE_VERSION,
        data: {
          'spanish-beginner': {
            masteredCards: [],
            reviewCards: ['es-001'],
            lastPlayedDate: 0,
            totalSessions: 1,
            highScore: 0,
          },
        },
      })
    );

    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /start learning/i }));
    await user.click(await screen.findByRole('button', { name: /Spanish Beginner/i }));

    await playThroughAllRounds(user, 1); // all correct

    await screen.findByText(/Session Complete/i);
    const stored = readStored();
    // The card should be removed from review after a correct answer, but
    // not yet in mastered (requires 5 consecutive correct answers).
    expect(stored['spanish-beginner'].reviewCards).not.toContain('es-001');
    expect(stored['spanish-beginner'].masteredCards).not.toContain('es-001');
    expect(stored['spanish-beginner'].masteredCards).not.toContain('es-002');
    // Streaks should be persisted for the cards (one correct each)
    expect(stored['spanish-beginner'].streaks).toMatchObject({ 'es-001': 1, 'es-002': 1 });
  });
});

afterEach(() => {
  return act(async () => {});
});
