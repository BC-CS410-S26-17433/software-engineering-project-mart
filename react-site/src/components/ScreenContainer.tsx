import React from 'react';
import { COLORS } from '../theme';

type Align = 'top' | 'center';

interface ScreenContainerProps {
  children: React.ReactNode;
  /** Background color of the screen. Defaults to the primary brand color. */
  backgroundColor?: string;
  /** Foreground/text color. Defaults to white. */
  textColor?: string;
  /** Optional padding shorthand. */
  padding?: string;
  /**
   * Vertical alignment of the children inside the flex column.
   * `'center'` (default) keeps the previous full-screen-centered layout
   * used by Start, Results, etc.
   * `'top'` pushes content to the top of the viewport for screens that
   * own their own header/HUD area.
   */
  align?: Align;
  /**
   * Render the container as a fixed-position semi-opaque overlay
   * suitable for pause/menu modals. When true, `backgroundColor`
   * defaults to a dim black wash and the container is positioned with
   * `inset: 0` so it fills the viewport on top of whatever is rendered
   * behind it.
   */
  overlay?: boolean;
  style?: React.CSSProperties;
}

/**
 * Full-viewport flex container used by the standalone screens (Start,
 * Auth, DeckSelect, Settings, Results) and the pause overlay. Provides
 * one consistent layout primitive instead of the same
 * `display:flex; flex-direction:column; min-height:100vh` block being
 * copy-pasted into every screen.
 */
export const ScreenContainer: React.FC<ScreenContainerProps> = ({
  children,
  backgroundColor,
  textColor = COLORS.WHITE,
  padding,
  align = 'center',
  overlay = false,
  style,
}) => {
  const justifyContent = align === 'top' ? 'flex-start' : 'center';
  const baseStyle: React.CSSProperties = overlay
    ? {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: backgroundColor ?? 'rgba(0, 0, 0, 0.7)',
        zIndex: 1000,
      }
    : {
        minHeight: '100vh',
        backgroundColor: backgroundColor ?? COLORS.PRIMARY,
      };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent,
        alignItems: 'center',
        color: textColor,
        fontFamily: 'Arial, sans-serif',
        padding,
        ...baseStyle,
        ...style,
      }}
    >
      {children}
    </div>
  );
};
