import React from 'react';
import { COLORS } from '../theme';
import type { ButtonVariant, ButtonSize } from '../types';

// Re-export for back-compat with existing imports
// (`import { ButtonVariant } from './Button'`).
export type { ButtonVariant, ButtonSize };

interface VariantColors {
  background: string;
  backgroundHover: string;
  text: string;
}

const VARIANTS: Record<ButtonVariant, VariantColors> = {
  primary: { background: COLORS.PRIMARY, backgroundHover: COLORS.PRIMARY_DARK, text: COLORS.WHITE },
  success: { background: COLORS.SUCCESS, backgroundHover: COLORS.SUCCESS_DARK, text: COLORS.WHITE },
  danger: { background: COLORS.DANGER, backgroundHover: COLORS.DANGER_DARK, text: COLORS.WHITE },
  warning: { background: COLORS.WARNING, backgroundHover: COLORS.WARNING_DARK, text: COLORS.WHITE },
  secondary: { background: COLORS.SECONDARY, backgroundHover: COLORS.SECONDARY_DARK, text: COLORS.WHITE },
};

const SIZES: Record<ButtonSize, { padding: string; fontSize: string }> = {
  sm: { padding: '8px 16px', fontSize: '14px' },
  md: { padding: '10px 20px', fontSize: '16px' },
  lg: { padding: '15px 40px', fontSize: '20px' },
};

interface ButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'style'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  style?: React.CSSProperties;
}

/**
 * Shared button component encapsulating the app's repeated style + hover
 * behavior. Falls back to inline styles to stay consistent with the rest of
 * the codebase.
 */
export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  style,
  onMouseEnter,
  onMouseLeave,
  children,
  ...rest
}) => {
  const colors = VARIANTS[variant];
  const sizing = SIZES[size];

  return (
    <button
      {...rest}
      onMouseEnter={(e) => {
        e.currentTarget.style.backgroundColor = colors.backgroundHover;
        onMouseEnter?.(e);
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = colors.background;
        onMouseLeave?.(e);
      }}
      style={{
        padding: sizing.padding,
        fontSize: sizing.fontSize,
        backgroundColor: colors.background,
        color: colors.text,
        border: 'none',
        borderRadius: '8px',
        cursor: 'pointer',
        fontWeight: 'bold',
        width: fullWidth ? '100%' : undefined,
        transition: 'background-color 0.2s',
        ...style,
      }}
    >
      {children}
    </button>
  );
};
