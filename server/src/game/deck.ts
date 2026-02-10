import { Card, SUITS, RANKS } from '../types/game.js';

/**
 * Creates a standard 52-card deck.
 */
export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const rank of RANKS) {
    for (const suit of SUITS) {
      deck.push(`${rank}${suit}` as Card);
    }
  }
  return deck;
}

/**
 * Fisher-Yates shuffle. Cryptographically uses Math.random
 * (sufficient for a social poker game; upgrade to crypto.getRandomValues for real money).
 */
export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Deal n cards off the top of the deck (mutates deck in place).
 */
export function dealCards(deck: Card[], count: number): Card[] {
  if (deck.length < count) {
    throw new Error(`Not enough cards in deck: need ${count}, have ${deck.length}`);
  }
  return deck.splice(0, count);
}

/**
 * Burn one card off the top of the deck (mutates deck in place).
 */
export function burnCard(deck: Card[]): Card {
  const [card] = dealCards(deck, 1);
  return card;
}
