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
          const theme = getDeckTheme(deck.id);
          return (
            <button
              key={deck.id}
              onClick={() => onSelectDeck(deck)}
              style={{
                padding: '20px',
                fontSize: '18px',
                background: theme.background,
                color: theme.textColor,
                border: 'none',
                borderRadius: '12px',
                cursor: 'pointer',
                fontWeight: 'bold',
                minWidth: '300px',
                textAlign: 'left',
                boxShadow: theme.shadow,
                transition: 'transform 120ms ease, box-shadow 120ms ease',
                textShadow: theme.textShadow,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = theme.hoverShadow;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = theme.shadow;
              }}
            >
              <div
                style={{
                  marginBottom: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  fontSize: '20px',
                }}
              >
                <span style={{ fontSize: '26px' }} aria-hidden>
                  {theme.flag}
                </span>
                <span>{deck.name}</span>
                {theme.levelBadge && (
                  <span
                    style={{
                      marginLeft: 'auto',
                      fontSize: '11px',
                      padding: '2px 8px',
                      borderRadius: '999px',
                      background: 'rgba(255,255,255,0.25)',
                      color: theme.textColor,
                      letterSpacing: '0.5px',
                      textTransform: 'uppercase',
                    }}
                  >
                    {theme.levelBadge}
                  </span>
                )}
              </div>
              <div
                style={{
                  fontSize: '14px',
                  opacity: 0.95,
                  display: 'flex',
                  gap: '16px',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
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

interface DeckTheme {
  background: string;
  textColor: string;
  textShadow?: string;
  shadow: string;
  hoverShadow: string;
  flag: string;
  levelBadge?: string;
}

function getDeckTheme(deckId: string): DeckTheme {
  const id = deckId.toLowerCase();
  const isSpanish = id.includes('spanish');
  const isFrench = id.includes('french');
  const level: 'beginner' | 'intermediate' | 'advanced' | undefined = id.includes('beginner')
    ? 'beginner'
    : id.includes('intermediate')
    ? 'intermediate'
    : id.includes('advanced')
    ? 'advanced'
    : undefined;
  const levelBadge = level ? level.charAt(0).toUpperCase() + level.slice(1) : undefined;

  if (isSpanish) {
    // Spanish flag-inspired red → gold gradient. Brighter for beginner, deeper for advanced.
    const palettes = {
      beginner: 'linear-gradient(135deg, #FF7A45 0%, #FFC400 100%)',
      intermediate: 'linear-gradient(135deg, #E63946 0%, #FFB400 100%)',
      advanced: 'linear-gradient(135deg, #B71C1C 0%, #FF8F00 100%)',
    };
    return {
      background: palettes[level ?? 'intermediate'],
      textColor: '#FFFFFF',
      textShadow: '0 1px 2px rgba(0,0,0,0.35)',
      shadow: '0 6px 14px rgba(198, 11, 30, 0.25)',
      hoverShadow: '0 10px 22px rgba(198, 11, 30, 0.35)',
      flag: '🇪🇸',
      levelBadge,
    };
  }
  if (isFrench) {
    // French tricolore-inspired blue → red gradient (skip white middle so text stays readable).
    const palettes = {
      beginner: 'linear-gradient(135deg, #4A90D9 0%, #F06A6A 100%)',
      intermediate: 'linear-gradient(135deg, #0055A4 0%, #EF4135 100%)',
      advanced: 'linear-gradient(135deg, #0A2C6B 0%, #B71C2F 100%)',
    };
    return {
      background: palettes[level ?? 'intermediate'],
      textColor: '#FFFFFF',
      textShadow: '0 1px 2px rgba(0,0,0,0.35)',
      shadow: '0 6px 14px rgba(0, 85, 164, 0.25)',
      hoverShadow: '0 10px 22px rgba(0, 85, 164, 0.35)',
      flag: '🇫🇷',
      levelBadge,
    };
  }
  // Generic fallback (keeps the original blue look)
  return {
    background: '#4A90D9',
    textColor: '#FFFFFF',
    shadow: '0 4px 10px rgba(0,0,0,0.15)',
    hoverShadow: '0 8px 18px rgba(0,0,0,0.2)',
    flag: '🌐',
    levelBadge,
  };
}
