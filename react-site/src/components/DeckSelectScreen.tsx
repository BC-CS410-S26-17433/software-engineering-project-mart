import React from 'react';
import { Deck } from '../types';
import { useProgress } from '../hooks/useProgress';
import { useSettings } from '../contexts/SettingsContext';
import { Button } from './Button';
import { COLORS } from '../theme';
import { DIFFICULTY_OPTIONS, getDeckTheme } from '../lib/constants';

interface DeckSelectScreenProps {
  decks: Deck[];
  onSelectDeck: (deck: Deck) => void;
  onOpenSettings?: () => void;
}

export const DeckSelectScreen: React.FC<DeckSelectScreenProps> = ({ decks, onSelectDeck, onOpenSettings }) => {
  const { getDeckStats } = useProgress();
  const { settings, updateSettings } = useSettings();

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        backgroundColor: COLORS.BACKGROUND_LIGHT,
        fontFamily: 'Arial, sans-serif',
        padding: '20px',
      }}
    >
      <div style={{ position: 'absolute', top: '20px', right: '20px' }}>
        {onOpenSettings && (
          <Button variant="secondary" size="md" onClick={onOpenSettings}>
            ⚙️ Settings
          </Button>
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
        <span style={{ fontSize: '14px', color: COLORS.TEXT_MUTED, fontWeight: 'bold' }}>🎯 Difficulty:</span>
        {DIFFICULTY_OPTIONS.map((opt) => {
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
                backgroundColor: active ? COLORS.PRIMARY : COLORS.WHITE,
                color: active ? COLORS.WHITE : COLORS.PRIMARY,
                border: `2px solid ${COLORS.PRIMARY}`,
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
