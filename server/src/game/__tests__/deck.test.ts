import { describe, it, expect } from 'vitest';
import { createDeck, shuffleDeck, dealCards, burnCard } from '../deck.js';

describe('Deck', () => {
  it('creates a standard 52-card deck', () => {
    const deck = createDeck();
    expect(deck).toHaveLength(52);

    // Check all unique
    const unique = new Set(deck);
    expect(unique.size).toBe(52);
  });

  it('contains all suits and ranks', () => {
    const deck = createDeck();
    const suits = new Set(deck.map(c => c[1]));
    const ranks = new Set(deck.map(c => c[0]));

    expect(suits.size).toBe(4);
    expect(ranks.size).toBe(13);
    expect(suits).toContain('s');
    expect(suits).toContain('h');
    expect(suits).toContain('d');
    expect(suits).toContain('c');
  });

  it('shuffles the deck (different order)', () => {
    const deck1 = createDeck();
    const deck2 = shuffleDeck(deck1);

    expect(deck2).toHaveLength(52);
    // Very unlikely to be in the same order
    const sameOrder = deck1.every((card, i) => card === deck2[i]);
    expect(sameOrder).toBe(false);
  });

  it('deals cards from the top and mutates deck', () => {
    const deck = createDeck();
    const initialLength = deck.length;
    const dealt = dealCards(deck, 5);

    expect(dealt).toHaveLength(5);
    expect(deck).toHaveLength(initialLength - 5);
  });

  it('throws when dealing more cards than available', () => {
    const deck = createDeck();
    expect(() => dealCards(deck, 53)).toThrow('Not enough cards');
  });

  it('burns a card (removes one from top)', () => {
    const deck = createDeck();
    const topCard = deck[0];
    const burned = burnCard(deck);

    expect(burned).toBe(topCard);
    expect(deck).toHaveLength(51);
  });
});
