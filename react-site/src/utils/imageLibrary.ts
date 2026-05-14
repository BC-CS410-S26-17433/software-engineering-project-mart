import { Deck, Card } from '../types';

export interface ImageLibraryEntry {
  word: string;
  correctImageUrl: string;
  confuserImageUrls: string[];
}

export type ImageLibrary = Record<string, ImageLibraryEntry>;

function slugifyWord(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export function getLocalImageForWord(word: string): string {
  const slug = slugifyWord(word);
  return slug ? `/images/answers/${slug}.jpg` : '/images/answers/unknown.jpg';
}

export function buildImageLibrary(deck: Deck): ImageLibrary {
  const allWords = new Set<string>();
  deck.cards.forEach((card) => {
    card.answers.forEach((answer) => allWords.add(answer));
  });

  const library: ImageLibrary = {};
  Array.from(allWords).forEach((word) => {
    library[word] = {
      word,
      correctImageUrl: getLocalImageForWord(word),
      confuserImageUrls: [],
    };
  });

  deck.cards.forEach((card) => {
    const correctWord = card.answers[0];
    if (!library[correctWord]) {
      library[correctWord] = {
        word: correctWord,
        correctImageUrl: getLocalImageForWord(correctWord),
        confuserImageUrls: [],
      };
    }

    // Prefer the deck's curated photo for the correct answer when provided.
    if (card.imageUrl) {
      library[correctWord].correctImageUrl = card.imageUrl;
    }

    const confusers = card.answers.slice(1).map((word) => getLocalImageForWord(word));
    const uniqueConfusers = Array.from(new Set(confusers));
    library[correctWord].confuserImageUrls = uniqueConfusers;
  });

  return library;
}

export function pickConfuserWord(card: Card, deck: Deck): string {
  const excluded = new Set(card.answers);
  const candidates = deck.cards
    .filter((candidate) => candidate.id !== card.id)
    .map((candidate) => candidate.answers[0])
    .filter((word) => !excluded.has(word));

  if (candidates.length > 0) {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  return deck.cards.find((candidate) => candidate.id !== card.id)?.answers[0] ?? card.answers[0];
}

export function getImageForWord(word: string, library: ImageLibrary): string {
  return library[word]?.correctImageUrl ?? '/images/answers/unknown.jpg';
}