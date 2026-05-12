import React from 'react';
import { Deck } from '../types';

interface DeckSelectScreenProps {
  decks: Deck[];
  onSelectDeck: (deck: Deck) => void;
}

export const DeckSelectScreen: React.FC<DeckSelectScreenProps> = ({ decks, onSelectDeck }) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        backgroundColor: '#f5f5f5',
        fontFamily: 'Arial, sans-serif',
      }}
    >
      <h1 style={{ fontSize: '36px', marginBottom: '40px' }}>Select a Deck</h1>
      <div style={{ display: 'grid', gap: '20px' }}>
        {decks.map((deck) => (
          <button
            key={deck.id}
            onClick={() => onSelectDeck(deck)}
            style={{
              padding: '20px',
              fontSize: '18px',
              backgroundColor: '#4A90D9',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: 'bold',
              minWidth: '300px',
            }}
          >
            <div>{deck.name}</div>
            <div style={{ fontSize: '14px', marginTop: '5px' }}>{deck.cards.length} cards</div>
          </button>
        ))}
      </div>
    </div>
  );
};
