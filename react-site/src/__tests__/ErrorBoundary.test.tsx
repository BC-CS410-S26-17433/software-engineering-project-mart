import React from 'react';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorBoundary } from '../components/ErrorBoundary';

const Boom: React.FC<{ throwOn: 'mount' | 'never' }> = ({ throwOn }) => {
  if (throwOn === 'mount') {
    throw new Error('boom message');
  }
  return <p>child rendered</p>;
};

describe('ErrorBoundary', () => {
  const originalError = console.error;
  beforeEach(() => {
    // React logs caught errors via console.error; silence to keep test
    // output readable while still letting our assertions run.
    console.error = vi.fn();
  });
  afterEach(() => {
    console.error = originalError;
  });

  it('renders children when no error', () => {
    render(
      <ErrorBoundary>
        <Boom throwOn="never" />
      </ErrorBoundary>,
    );
    expect(screen.getByText('child rendered')).toBeInTheDocument();
  });

  it('renders fallback UI when a child throws', () => {
    render(
      <ErrorBoundary>
        <Boom throwOn="mount" />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();
    expect(screen.getByText(/boom message/)).toBeInTheDocument();
  });

  it('reset button clears the error and re-renders children', async () => {
    const user = userEvent.setup();
    // Mutable flag so the second render doesn't throw.
    let shouldThrow = true;
    const Toggle: React.FC = () => {
      if (shouldThrow) {
        throw new Error('first time');
      }
      return <p>recovered</p>;
    };

    render(
      <ErrorBoundary>
        <Toggle />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
    shouldThrow = false;
    await user.click(screen.getByRole('button', { name: /try again/i }));
    expect(screen.getByText('recovered')).toBeInTheDocument();
  });

  it('honors a custom fallback prop', () => {
    render(
      <ErrorBoundary fallback={(err) => <p>custom: {err.message}</p>}>
        <Boom throwOn="mount" />
      </ErrorBoundary>,
    );
    expect(screen.getByText('custom: boom message')).toBeInTheDocument();
  });
});
