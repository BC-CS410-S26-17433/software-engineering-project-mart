import React from 'react';

interface AnswerCardProps {
  answer: string;
  isSelected: boolean;
  isCorrect?: boolean;
  isRevealed?: boolean;
  onClick: () => void;
  disabled?: boolean;
}

export const AnswerCard: React.FC<AnswerCardProps> = ({
  answer,
  isSelected,
  isCorrect,
  isRevealed,
  onClick,
  disabled,
}) => {
  let backgroundColor = '#e0e0e0';
  if (isSelected) {
    backgroundColor = isRevealed ? (isCorrect ? '#4CAF50' : '#f44336') : '#2196F3';
  }

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        padding: '15px 20px',
        margin: '10px',
        fontSize: '16px',
        fontWeight: 'bold',
        border: '2px solid #333',
        borderRadius: '8px',
        backgroundColor,
        color: 'white',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.6 : 1,
        transition: 'background-color 0.3s ease',
        minWidth: '200px',
      }}
    >
      {answer}
      {isRevealed && isCorrect && ' ✓'}
      {isRevealed && !isCorrect && isSelected && ' ✗'}
    </button>
  );
};
