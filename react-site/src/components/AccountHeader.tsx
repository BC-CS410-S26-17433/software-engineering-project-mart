import React from 'react';
import { useAuth } from '../contexts/AuthContext';

interface AccountHeaderProps {
  /**
   * Called when the user clicks "Sign in / Sign up" to go to the auth screen.
   */
  onSignInClick: () => void;
  /**
   * Called when the user clicks "Log out". The component already triggers
   * signOut() from AuthContext; the parent should use this hook to reset
   * any in-progress session state and route the user to the auth screen.
   */
  onLogOut: () => void;
}

/**
 * Small fixed-position account widget shown in the top-right of post-login
 * screens. When signed in it shows the display name plus a "Log out" button
 * that returns the user to the login page. When signed out it shows a single
 * "Sign in / Sign up" button.
 */
export const AccountHeader: React.FC<AccountHeaderProps> = ({ onSignInClick, onLogOut }) => {
  const { user, signOut } = useAuth();

  return (
    <div
      style={{
        position: 'fixed',
        top: 12,
        left: 12,
        color: 'white',
        fontFamily: 'Arial, sans-serif',
        fontSize: 14,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '4px 8px',
        borderRadius: 6,
        background: 'rgba(0, 0, 0, 0.35)',
        zIndex: 1000,
      }}
    >
      {user ? (
        <>
          <span>
            Signed in as <strong>{user.displayName}</strong>
          </span>
          <button
            type="button"
            onClick={() => {
              signOut();
              onLogOut();
            }}
            style={accountButtonStyle}
          >
            Log out
          </button>
        </>
      ) : (
        <button type="button" onClick={onSignInClick} style={accountButtonStyle}>
          Sign in / Sign up
        </button>
      )}
    </div>
  );
};

const accountButtonStyle: React.CSSProperties = {
  background: 'transparent',
  color: 'white',
  border: '1px solid rgba(255,255,255,0.6)',
  borderRadius: 6,
  padding: '4px 10px',
  cursor: 'pointer',
};
