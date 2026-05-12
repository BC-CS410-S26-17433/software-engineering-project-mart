import { Deck } from '../types';

// Sample Spanish deck from design doc A5
export const spanishDeck: Deck = {
  id: 'spanish-beginner-001',
  name: 'Spanish Beginner Vocabulary',
  description: 'Essential Spanish words for beginners',
  language: 'Spanish',
  cards: [
    {
      id: 'es-001',
      targetWord: 'casa',
      targetPronunciation: 'KAH-sah',
      answers: ['house', 'car', 'tree', 'book'],
      difficulty: 'beginner',
      topic: 'home',
    },
    {
      id: 'es-002',
      targetWord: 'gato',
      targetPronunciation: 'GAH-toh',
      answers: ['cat', 'dog', 'bird', 'fish'],
      difficulty: 'beginner',
      topic: 'animals',
    },
    {
      id: 'es-003',
      targetWord: 'perro',
      targetPronunciation: 'PEH-rroh',
      answers: ['dog', 'cat', 'horse', 'rabbit'],
      difficulty: 'beginner',
      topic: 'animals',
    },
    {
      id: 'es-004',
      targetWord: 'manzana',
      targetPronunciation: 'mahn-ZAH-nah',
      answers: ['apple', 'orange', 'banana', 'grape'],
      difficulty: 'beginner',
      topic: 'food',
    },
    {
      id: 'es-005',
      targetWord: 'agua',
      targetPronunciation: 'AH-gwah',
      answers: ['water', 'juice', 'milk', 'coffee'],
      difficulty: 'beginner',
      topic: 'food',
    },
    {
      id: 'es-006',
      targetWord: 'caminar',
      targetPronunciation: 'kah-mee-NAHR',
      answers: ['walk', 'run', 'jump', 'sit'],
      difficulty: 'intermediate',
      topic: 'actions',
    },
    {
      id: 'es-007',
      targetWord: 'hablar',
      targetPronunciation: 'ah-BLAHR',
      answers: ['speak', 'listen', 'write', 'read'],
      difficulty: 'intermediate',
      topic: 'actions',
    },
    {
      id: 'es-008',
      targetWord: 'puerta',
      targetPronunciation: 'PWEHR-tah',
      answers: ['door', 'window', 'wall', 'floor'],
      difficulty: 'beginner',
      topic: 'home',
    },
    {
      id: 'es-009',
      targetWord: 'mesa',
      targetPronunciation: 'MEH-sah',
      answers: ['table', 'chair', 'bed', 'desk'],
      difficulty: 'beginner',
      topic: 'home',
    },
    {
      id: 'es-010',
      targetWord: 'libro',
      targetPronunciation: 'LEE-broh',
      answers: ['book', 'pen', 'paper', 'pencil'],
      difficulty: 'beginner',
      topic: 'school',
    },
  ],
};

export const availableDecks: Deck[] = [spanishDeck];
