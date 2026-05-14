import React from 'react';
import { Deck } from '../types';
import { useProgress } from '../hooks/useProgress';
import { useSettings, GameSettings } from '../contexts/SettingsContext';

interface DeckSelectScreenProps {
  decks: Deck[];
  onSelectDeck: (deck: Deck) => void;
  onOpenSettings?: () => void;
}

export const DeckSelectScreen: React.FC<DeckSelectScreenProps> = ({ decks, onSelectDeck, onOpenSettings }) => {
  const { getDeckStats } = useProgress();
  const { settings, updateSettings } = useSettings();

  const difficultyOptions: { value: GameSettings['difficultyMultiplier']; label: string }[] = [
    { value: 1, label: 'Beginner (1x)' },
    { value: 1.5, label: 'Normal (1.5x)' },
    { value: 2, label: 'Advanced (2x)' },
  ];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        backgroundColor: '#f5f5f5',
        fontFamily: 'Arial, sans-serif',
        padding: '20px',
      }}
    >
      <div style={{ position: 'absolute', top: '20px', right: '20px' }}>
        {onOpenSettings && (
          <button
            onClick={onOpenSettings}
            style={{
              padding: '10px 20px',
              fontSize: '16px',
              backgroundColor: '#95a5a6',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: 'bold',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#7f8c8d')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#95a5a6')}
          >
            ⚙️ Settings
          </button>
        )}
      </div>
      <h1 style={{ fontSize: '36px', marginBottom: '20px' }}>Select a Deck</h1>

      {/* Quick difficulty selector */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          marginBottom: '24px',
          alignItems: 'center',
          flexWrap: 'wrap',
          justifyContent: 'center',
        }}
        role="radiogroup"
        aria-label="Difficulty"
      >
        <span style={{ fontSize: '14px', color: '#4a5568', fontWeight: 'bold' }}>🎯 Difficulty:</span>
        {difficultyOptions.map((opt) => {
          const active = settings.difficultyMultiplier === opt.value;
          return (
            <button
              key={opt.value}
              role="radio"
              aria-checked={active}
              onClick={() => updateSettings({ difficultyMultiplier: opt.value })}
              style={{
                padding: '6px 14px',
                fontSize: '14px',
                backgroundColor: active ? '#4A90D9' : '#ffffff',
                color: active ? '#ffffff' : '#4A90D9',
                border: '2px solid #4A90D9',
                borderRadius: '20px',
                cursor: 'pointer',
                fontWeight: 'bold',
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div style={{ display: 'grid', gap: '20px', maxWidth: '600px' }}>
        {decks.map((deck) => {
          const stats = getDeckStats(deck.id);
          return (
            <button
              key={deck.id}
              onClick={() => onSelectDeck(deck)}
              style={{
                padding: '20px',
                fontSize: '18px',
                backgroundColor: '#4A90D9',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 'bold',
                minWidth: '300px',
                textAlign: 'left',
              }}
            >
              <div style={{ marginBottom: '8px' }}>{deck.name}</div>
              <div
                style={{
                  fontSize: '14px',
                  opacity: 0.9,
                  display: 'flex',
                  gap: '16px',
                  justifyContent: 'space-between',
                }}
              >
                <span>📚 {deck.cards.length} cards</span>
                {stats.totalSessions > 0 && (
                  <>
                    <span>✅ {stats.masteredCount} mastered</span>
                    <span>🔄 {stats.reviewCount} review</span>
                    <span>⭐ {stats.highScore} pts</span>
                  </>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
