import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { DeckSelectScreen } from '../components/DeckSelectScreen';
import { SettingsProvider } from '../contexts/SettingsContext';
import { Deck } from '../types';
import { STORAGE_VERSION } from '../utils/storage';

const wrap = (ui: React.ReactNode) => render(<SettingsProvider>{ui}</SettingsProvider>);

const decks: Deck[] = [
  {
    id: 'd1',
    name: 'Spanish Beginner',
    description: '',
    language: 'Spanish',
    cards: [
      {
        id: 'c1',
        targetWord: 'casa',
        targetPronunciation: 'KAH-sah',
        answers: ['house', 'car'],
        difficulty: 'beginner',
        topic: 'home',
      },
    ],
  },
];

describe('DeckSelectScreen', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders deck cards', () => {
    wrap(<DeckSelectScreen decks={decks} onSelectDeck={() => {}} />);
    expect(screen.getByRole('button', { name: /Spanish Beginner/i })).toBeInTheDocument();
  });

  it('calls onSelectDeck when a deck is clicked', () => {
    const onSelectDeck = vi.fn();
    wrap(<DeckSelectScreen decks={decks} onSelectDeck={onSelectDeck} />);
    fireEvent.click(screen.getByRole('button', { name: /Spanish Beginner/i }));
    expect(onSelectDeck).toHaveBeenCalledWith(decks[0]);
  });

  it('renders settings button when onOpenSettings provided and toggles hover', () => {
    const onOpenSettings = vi.fn();
    wrap(<DeckSelectScreen decks={decks} onSelectDeck={() => {}} onOpenSettings={onOpenSettings} />);
    const btn = screen.getByRole('button', { name: /settings/i }) as HTMLButtonElement;
    fireEvent.mouseEnter(btn);
    expect(btn.style.backgroundColor).toBe('rgb(127, 140, 141)');
    fireEvent.mouseLeave(btn);
    expect(btn.style.backgroundColor).toBe('rgb(149, 165, 166)');
    fireEvent.click(btn);
    expect(onOpenSettings).toHaveBeenCalled();
  });

  it('hides settings button when onOpenSettings is not provided', () => {
    wrap(<DeckSelectScreen decks={decks} onSelectDeck={() => {}} />);
    expect(screen.queryByRole('button', { name: /settings/i })).not.toBeInTheDocument();
  });

  it('updates difficulty via radio buttons', () => {
    wrap(<DeckSelectScreen decks={decks} onSelectDeck={() => {}} />);
    const advanced = screen.getByRole('radio', { name: /Advanced/i });
    fireEvent.click(advanced);
    expect(advanced).toHaveAttribute('aria-checked', 'true');
  });

  it('shows deck stats when totalSessions > 0', () => {
    localStorage.setItem(
      'linguaplay_progress',
      JSON.stringify({
        v: STORAGE_VERSION,
        data: {
          d1: { masteredCards: ['c1'], reviewCards: [], lastPlayedDate: 0, totalSessions: 1, highScore: 50 },
        },
      })
    );
    wrap(<DeckSelectScreen decks={decks} onSelectDeck={() => {}} />);
    expect(screen.getByText(/mastered/)).toBeInTheDocument();
    expect(screen.getByText(/50 pts/)).toBeInTheDocument();
  });

  it('renders a button for every deck across multiple languages', () => {
    const multilingualDecks: Deck[] = [
      { ...decks[0], id: 'es-b', name: 'Spanish Beginner', language: 'Spanish' },
      { ...decks[0], id: 'es-i', name: 'Spanish Intermediate', language: 'Spanish' },
      { ...decks[0], id: 'es-a', name: 'Spanish Advanced', language: 'Spanish' },
      { ...decks[0], id: 'fr-b', name: 'French Beginner', language: 'French' },
      { ...decks[0], id: 'fr-i', name: 'French Intermediate', language: 'French' },
      { ...decks[0], id: 'fr-a', name: 'French Advanced', language: 'French' },
    ];
    wrap(<DeckSelectScreen decks={multilingualDecks} onSelectDeck={() => {}} />);
    for (const deck of multilingualDecks) {
      expect(screen.getByRole('button', { name: new RegExp(deck.name, 'i') })).toBeInTheDocument();
    }
  });
});
