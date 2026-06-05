import React from 'react';
import { useSettings } from '../contexts/SettingsContext';
import { Button } from './Button';
import { COLORS } from '../theme';
import { DIFFICULTY_LABELS, DIFFICULTY_OPTIONS, difficultyLabelWithMultiplier } from '../lib/constants';
import { SETTINGS_RANGES, clampRoundTime, clampNumCards } from '../lib/validation';

interface SettingsScreenProps {
  onClose: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onClose }) => {
  const { settings, updateSettings, resetSettings } = useSettings();

  const handleTimeChange = (time: number) => {
    updateSettings({ roundTimeSeconds: clampRoundTime(time) });
  };

  const handleCardsChange = (count: number) => {
    updateSettings({ numCards: clampNumCards(count) });
  };

  const handleDifficultyChange = (multiplier: 1 | 1.5 | 2) => {
    updateSettings({ difficultyMultiplier: multiplier });
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        backgroundColor: COLORS.BACKGROUND_LIGHT,
        padding: '20px',
        fontFamily: 'Arial, sans-serif',
      }}
    >
      <div
        style={{
          backgroundColor: COLORS.WHITE,
          padding: '40px',
          borderRadius: '12px',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
          maxWidth: '500px',
          width: '100%',
        }}
      >
        <h1 style={{ fontSize: '36px', marginBottom: '30px', color: COLORS.TEXT_DARK }}>⚙️ Settings</h1>

        {/* Round Time Setting */}
        <div style={{ marginBottom: '30px' }}>
          <label style={{ fontSize: '16px', fontWeight: 'bold', color: COLORS.TEXT_DARK, display: 'block', marginBottom: '10px' }}>
            ⏱️ Round Time: {settings.roundTimeSeconds}s
          </label>
          <input
            type="range"
            min={SETTINGS_RANGES.roundTimeSeconds.min}
            max={SETTINGS_RANGES.roundTimeSeconds.max}
            value={settings.roundTimeSeconds}
            onChange={(e) => handleTimeChange(parseInt(e.target.value))}
            style={{
              width: '100%',
              height: '8px',
              borderRadius: '5px',
              background: COLORS.PRIMARY,
              outline: 'none',
              WebkitAppearance: 'none',
              appearance: 'none',
              cursor: 'pointer',
            }}
          />
          <div style={{ fontSize: '12px', color: COLORS.TEXT_MUTED, marginTop: '8px' }}>
            Faster for experts, slower for beginners
          </div>
        </div>

        {/* Number of Cards Setting */}
        <div style={{ marginBottom: '30px' }}>
          <label style={{ fontSize: '16px', fontWeight: 'bold', color: COLORS.TEXT_DARK, display: 'block', marginBottom: '10px' }}>
            📚 Cards per Session: {settings.numCards}
          </label>
          <input
            type="range"
            min={SETTINGS_RANGES.numCards.min}
            max={SETTINGS_RANGES.numCards.max}
            step="5"
            value={settings.numCards}
            onChange={(e) => handleCardsChange(parseInt(e.target.value))}
            style={{
              width: '100%',
              height: '8px',
              borderRadius: '5px',
              background: COLORS.SUCCESS_DARK,
              outline: 'none',
              WebkitAppearance: 'none',
              appearance: 'none',
              cursor: 'pointer',
            }}
          />
          <div style={{ fontSize: '12px', color: COLORS.TEXT_MUTED, marginTop: '8px' }}>
            More cards = longer session
          </div>
        </div>

        {/* Difficulty Multiplier Setting */}
        <div style={{ marginBottom: '30px' }}>
          <label style={{ fontSize: '16px', fontWeight: 'bold', color: COLORS.TEXT_DARK, display: 'block', marginBottom: '10px' }}>
            🎯 Difficulty Level
          </label>
          <div style={{ display: 'flex', gap: '10px' }}>
            {DIFFICULTY_OPTIONS.map((option) => {
              const active = settings.difficultyMultiplier === option.value;
              return (
                <button
                  key={option.value}
                  onClick={() => handleDifficultyChange(option.value)}
                  style={{
                    flex: 1,
                    padding: '12px',
                    fontSize: '14px',
                    fontWeight: 'bold',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    backgroundColor: active ? COLORS.PRIMARY : '#e0e0e0',
                    color: active ? COLORS.WHITE : COLORS.TEXT_DARK,
                    transition: 'background-color 0.2s',
                  }}
                >
                  {DIFFICULTY_LABELS[option.value]}
                </button>
              );
            })}
          </div>
          <div style={{ fontSize: '12px', color: COLORS.TEXT_MUTED, marginTop: '8px' }}>
            {difficultyLabelWithMultiplier(settings.difficultyMultiplier)} - Points multiplied by this value
          </div>
        </div>

        {/* Buttons */}
        <div style={{ display: 'flex', gap: '10px', marginTop: '40px' }}>
          <Button
            variant="danger"
            fullWidth
            onClick={() => {
              resetSettings();
              onClose();
            }}
            style={{ flex: 1, padding: '12px' }}
          >
            Reset to Default
          </Button>

          <Button
            variant="success"
            fullWidth
            onClick={onClose}
            style={{ flex: 1, padding: '12px' }}
          >
            Done
          </Button>
        </div>
      </div>
    </div>
  );
};
