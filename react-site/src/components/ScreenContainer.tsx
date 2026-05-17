import React from 'react';
import { COLORS } from '../theme';

interface ScreenContainerProps {
  children: React.ReactNode;
  backgroundColor?: string;
  textColor?: string;
  padding?: string;
  style?: React.CSSProperties;
}

/**
 * Full-viewport flex container centered both axes, used by the standalone
 * screens (Start, Results, Settings, Pause modal).
 */
export const ScreenContainer: React.FC<ScreenContainerProps> = ({
  children,
  backgroundColor = COLORS.PRIMARY,
  textColor = COLORS.WHITE,
  padding,
  style,
}) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      backgroundColor,
      color: textColor,
      fontFamily: 'Arial, sans-serif',
      padding,
      ...style,
    }}
  >
    {children}
  </div>
);
