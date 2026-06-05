import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { AuthError } from '../auth/userRepository';
import { COLORS } from '../theme';
import type { AuthMode } from '../types';

interface AuthScreenProps {
  onContinue: () => void;
}

/**
 * Combined sign-in / sign-up screen with a "continue as guest" escape
 * hatch. The form lives entirely client-side -- no network calls -- so
 * submission is fast and there's no error class to handle beyond the
 * `AuthError` codes from the user repository.
 */
export const AuthScreen: React.FC<AuthScreenProps> = ({ onContinue }) => {
  const { signIn, signUp, continueAsGuest } = useAuth();
  const [mode, setMode] = useState<AuthMode>('signIn');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (mode === 'signUp' && password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signUp') {
        await signUp(username, password);
      } else {
        await signIn(username, password);
      }
      onContinue();
    } catch (err) {
      if (err instanceof AuthError) {
        setError(err.message);
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGuest = () => {
    continueAsGuest();
    onContinue();
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        backgroundColor: COLORS.PRIMARY,
        color: COLORS.WHITE,
        fontFamily: 'Arial, sans-serif',
        padding: '24px',
      }}
    >
      <h1 style={{ fontSize: '40px', marginBottom: '8px' }}>🎓 LinguaPlay</h1>
      <p style={{ marginTop: 0, marginBottom: '24px', opacity: 0.9 }}>
        {mode === 'signIn' ? 'Sign in to keep your progress.' : 'Create an account.'}
      </p>

      <form
        onSubmit={submit}
        style={{
          backgroundColor: 'rgba(255,255,255,0.12)',
          padding: '24px',
          borderRadius: '12px',
          width: '100%',
          maxWidth: '360px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
        aria-label={mode === 'signIn' ? 'Sign in' : 'Create account'}
      >
        <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <span>Username</span>
          <input
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            minLength={3}
            maxLength={32}
            style={inputStyle}
          />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <span>Password</span>
          <input
            type="password"
            autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            style={inputStyle}
          />
        </label>

        {mode === 'signUp' && (
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span>Confirm password</span>
            <input
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              minLength={8}
              style={inputStyle}
            />
          </label>
        )}

        {error && (
          <p role="alert" style={{ color: '#FFE0E0', marginTop: '4px', marginBottom: 0 }}>
            {error}
          </p>
        )}

        <button type="submit" disabled={busy} style={primaryButton}>
          {busy ? 'Working…' : mode === 'signIn' ? 'Sign in' : 'Create account'}
        </button>

        <button
          type="button"
          onClick={() => {
            setMode(mode === 'signIn' ? 'signUp' : 'signIn');
            setError(null);
          }}
          style={linkButton}
        >
          {mode === 'signIn' ? 'Need an account? Sign up.' : 'Already have one? Sign in.'}
        </button>

        <button type="button" onClick={handleGuest} style={ghostButton}>
          Continue as guest
        </button>
      </form>

      <p style={{ marginTop: '16px', fontSize: '12px', opacity: 0.85, maxWidth: '360px', textAlign: 'center' }}>
        Accounts and progress are stored only on this device. There is no
        password reset because there is no server -- choose something you
        will remember.
      </p>
    </div>
  );
};

const inputStyle: React.CSSProperties = {
  padding: '10px 12px',
  fontSize: '16px',
  borderRadius: '6px',
  border: '1px solid rgba(255,255,255,0.4)',
  backgroundColor: 'rgba(255,255,255,0.95)',
  color: '#222',
};

const primaryButton: React.CSSProperties = {
  padding: '12px 18px',
  fontSize: '16px',
  fontWeight: 'bold',
  backgroundColor: COLORS.SUCCESS,
  color: COLORS.WHITE,
  border: 'none',
  borderRadius: '8px',
  cursor: 'pointer',
};

const linkButton: React.CSSProperties = {
  background: 'transparent',
  color: COLORS.WHITE,
  border: 'none',
  textDecoration: 'underline',
  cursor: 'pointer',
  fontSize: '14px',
};

const ghostButton: React.CSSProperties = {
  background: 'transparent',
  color: COLORS.WHITE,
  border: '1px solid rgba(255,255,255,0.5)',
  borderRadius: '8px',
  padding: '10px 18px',
  cursor: 'pointer',
  fontSize: '14px',
};
