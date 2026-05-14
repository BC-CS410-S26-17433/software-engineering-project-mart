import React from 'react';
import { useSettings } from '../contexts/SettingsContext';

interface SettingsScreenProps {
  onClose: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onClose }) => {
  const { settings, updateSettings, resetSettings } = useSettings();

  const handleTimeChange = (time: number) => {
    updateSettings({ roundTimeSeconds: Math.max(15, Math.min(60, time)) });
  };

  const handleCardsChange = (count: number) => {
    updateSettings({ numCards: Math.max(5, Math.min(50, count)) });
  };

  const handleDifficultyChange = (multiplier: 1 | 1.5 | 2) => {
    updateSettings({ difficultyMultiplier: multiplier });
  };

  const getDifficultyLabel = (mult: number) => {
    switch (mult) {
      case 1:
        return 'Beginner (1x)';
      case 1.5:
        return 'Normal (1.5x)';
      case 2:
        return 'Advanced (2x)';
      default:
        return 'Unknown';
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        backgroundColor: '#f5f5f5',
        padding: '20px',
        fontFamily: 'Arial, sans-serif',
      }}
    >
      <div
        style={{
          backgroundColor: 'white',
          padding: '40px',
          borderRadius: '12px',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
          maxWidth: '500px',
          width: '100%',
        }}
      >
        <h1 style={{ fontSize: '36px', marginBottom: '30px', color: '#333' }}>⚙️ Settings</h1>

        {/* Round Time Setting */}
        <div style={{ marginBottom: '30px' }}>
          <label style={{ fontSize: '16px', fontWeight: 'bold', color: '#333', display: 'block', marginBottom: '10px' }}>
            ⏱️ Round Time: {settings.roundTimeSeconds}s
          </label>
          <input
            type="range"
            min="15"
            max="60"
            value={settings.roundTimeSeconds}
            onChange={(e) => handleTimeChange(parseInt(e.target.value))}
            style={{
              width: '100%',
              height: '8px',
              borderRadius: '5px',
              background: '#4A90D9',
              outline: 'none',
              WebkitAppearance: 'none',
              appearance: 'none',
              cursor: 'pointer',
            }}
          />
          <div style={{ fontSize: '12px', color: '#666', marginTop: '8px' }}>
            Faster for experts, slower for beginners
          </div>
        </div>

        {/* Number of Cards Setting */}
        <div style={{ marginBottom: '30px' }}>
          <label style={{ fontSize: '16px', fontWeight: 'bold', color: '#333', display: 'block', marginBottom: '10px' }}>
            📚 Cards per Session: {settings.numCards}
          </label>
          <input
            type="range"
            min="5"
            max="50"
            step="5"
            value={settings.numCards}
            onChange={(e) => handleCardsChange(parseInt(e.target.value))}
            style={{
              width: '100%',
              height: '8px',
              borderRadius: '5px',
              background: '#27AE60',
              outline: 'none',
              WebkitAppearance: 'none',
              appearance: 'none',
              cursor: 'pointer',
            }}
          />
          <div style={{ fontSize: '12px', color: '#666', marginTop: '8px' }}>
            More cards = longer session
          </div>
        </div>

        {/* Difficulty Multiplier Setting */}
        <div style={{ marginBottom: '30px' }}>
          <label style={{ fontSize: '16px', fontWeight: 'bold', color: '#333', display: 'block', marginBottom: '10px' }}>
            🎯 Difficulty Level
          </label>
          <div style={{ display: 'flex', gap: '10px' }}>
            {[
              { label: 'Beginner', value: 1 as const },
              { label: 'Normal', value: 1.5 as const },
              { label: 'Advanced', value: 2 as const },
            ].map((option) => (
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
                  backgroundColor:
                    settings.difficultyMultiplier === option.value ? '#4A90D9' : '#e0e0e0',
                  color: settings.difficultyMultiplier === option.value ? 'white' : '#333',
                  transition: 'background-color 0.2s',
                }}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div style={{ fontSize: '12px', color: '#666', marginTop: '8px' }}>
            {getDifficultyLabel(settings.difficultyMultiplier)} - Points multiplied by this value
          </div>
        </div>

        {/* Buttons */}
        <div style={{ display: 'flex', gap: '10px', marginTop: '40px' }}>
          <button
            onClick={() => {
              resetSettings();
              onClose();
            }}
            style={{
              flex: 1,
              padding: '12px',
              fontSize: '16px',
              fontWeight: 'bold',
              backgroundColor: '#e74c3c',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              transition: 'background-color 0.2s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#c0392b')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#e74c3c')}
          >
            Reset to Default
          </button>

          <button
            onClick={onClose}
            style={{
              flex: 1,
              padding: '12px',
              fontSize: '16px',
              fontWeight: 'bold',
              backgroundColor: '#2ECC71',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              transition: 'background-color 0.2s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#27AE60')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#2ECC71')}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
