/**
 * Top-level React error boundary.
 *
 * Catches render-phase exceptions anywhere in the tree below it and
 * renders a fallback UI instead of leaving the user with a blank screen.
 * Use as the outermost wrapper inside `App` so that a thrown exception in
 * render/constructor/lifecycle methods produces a usable error surface (with
 * a "Try again" affordance) rather than a blank screen.
 * Note: error boundaries do not catch errors in event handlers or async code
 * (including `useEffect`).
 *
 * Errors are also logged via the security audit log so an unexpected
 * crash leaves a forensic breadcrumb without requiring a remote logger.
 */

import React from 'react';
import { COLORS } from '../theme';
import { Button } from './Button';
import { ScreenContainer } from './ScreenContainer';
import { recordSecurityEvent } from '../utils/securityAudit';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  /**
   * Optional custom fallback. Receives the captured error and a reset
   * callback that clears the error state so the wrapped tree re-mounts.
   */
  fallback?: (error: Error, reset: () => void) => React.ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // Log to the audit ring buffer; truncate the stack so a runaway
    // recursive error doesn't push every other audit entry out.
    recordSecurityEvent('app.unhandled_error', {
      name: error.name,
      componentStack: (info.componentStack ?? '').slice(0, 500),
    });
    // Also surface in the console for dev visibility.
    console.error('[ErrorBoundary]', error, info);
  }

  reset = (): void => {
    this.setState({ error: null });
  };

  render(): React.ReactNode {
    const { error } = this.state;
    if (!error) {
      return this.props.children;
    }
    if (this.props.fallback) {
      return this.props.fallback(error, this.reset);
    }
    return (
      <ScreenContainer
        backgroundColor={COLORS.BACKGROUND_LIGHT}
        textColor={COLORS.TEXT_DARK}
        padding="24px"
      >
        <div role="alert" style={{ maxWidth: '520px', textAlign: 'center' }}>
          <h1 style={{ marginBottom: '12px' }}>Something went wrong</h1>
          <p style={{ marginBottom: '20px', color: COLORS.TEXT_MUTED }}>
            The app hit an unexpected error and could not continue.
            Your saved progress is unaffected.
          </p>
          <pre
            style={{
              textAlign: 'left',
              padding: '12px',
              borderRadius: '8px',
              backgroundColor: COLORS.WHITE,
              border: '1px solid #d0d7de',
              overflow: 'auto',
              maxHeight: '180px',
              fontSize: '13px',
              marginBottom: '20px',
            }}
          >
            {error.message}
          </pre>
          <Button variant="primary" size="md" onClick={this.reset}>
            Try again
          </Button>
        </div>
      </ScreenContainer>
    );
  }
}
