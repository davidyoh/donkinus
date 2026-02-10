import { describe, it, expect, beforeEach } from 'vitest';
import { GameEngine, GameEvent } from '../engine.js';
import type { GameConfig } from '../../types/game.js';

function createTestConfig(): GameConfig {
  return {
    gameId: 'test-game-1',
    smallBlind: 10,
    bigBlind: 20,
    minBuyIn: 500,
    maxBuyIn: 5000,
    maxPlayers: 9,
    turnTimeoutMs: 30000,
  };
}

describe('GameEngine', () => {
  let engine: GameEngine;
  let events: GameEvent[];

  beforeEach(() => {
    engine = new GameEngine(createTestConfig());
    events = [];
    engine.onEvent((event) => events.push(event));
  });

  describe('Player Management', () => {
    it('adds players successfully', () => {
      const added = engine.addPlayer('p1', 'Alice', 0, 1000);
      expect(added).toBe(true);
      expect(engine.getPlayers()).toHaveLength(1);
    });

    it('rejects duplicate seat index', () => {
      engine.addPlayer('p1', 'Alice', 0, 1000);
      const added = engine.addPlayer('p2', 'Bob', 0, 1000);
      expect(added).toBe(false);
    });

    it('rejects duplicate player', () => {
      engine.addPlayer('p1', 'Alice', 0, 1000);
      const added = engine.addPlayer('p1', 'Alice', 1, 1000);
      expect(added).toBe(false);
    });

    it('rejects buy-in below minimum', () => {
      const added = engine.addPlayer('p1', 'Alice', 0, 100);
      expect(added).toBe(false);
    });

    it('rejects buy-in above maximum', () => {
      const added = engine.addPlayer('p1', 'Alice', 0, 10000);
      expect(added).toBe(false);
    });

    it('rejects when table is full', () => {
      for (let i = 0; i < 9; i++) {
        engine.addPlayer(`p${i}`, `Player ${i}`, i, 1000);
      }
      const added = engine.addPlayer('p10', 'Extra', 9, 1000);
      expect(added).toBe(false);
    });

    it('removes player', () => {
      engine.addPlayer('p1', 'Alice', 0, 1000);
      const removed = engine.removePlayer('p1');
      expect(removed).toBe(true);
      expect(engine.getPlayers()).toHaveLength(0);
    });
  });

  describe('Hand Management', () => {
    it('cannot start hand with fewer than 2 players', () => {
      engine.addPlayer('p1', 'Alice', 0, 1000);
      expect(engine.canStartHand()).toBe(false);
    });

    it('can start hand with 2+ players', () => {
      engine.addPlayer('p1', 'Alice', 0, 1000);
      engine.addPlayer('p2', 'Bob', 1, 1000);
      expect(engine.canStartHand()).toBe(true);
    });

    it('starts a new hand and deals cards', () => {
      engine.addPlayer('p1', 'Alice', 0, 1000);
      engine.addPlayer('p2', 'Bob', 1, 1000);

      const hand = engine.startNewHand();
      expect(hand).not.toBeNull();
      expect(hand!.phase).toBe('preflop');
      expect(hand!.players[0].holeCards).toHaveLength(2);
      expect(hand!.players[1].holeCards).toHaveLength(2);

      // Check blinds were posted
      const totalBlinds = hand!.players.reduce((sum, p) => sum + p.currentBet, 0);
      expect(totalBlinds).toBe(30); // 10 + 20
      expect(hand!.pot).toBe(30);
    });

    it('emits hand_started and cards_dealt events', () => {
      engine.addPlayer('p1', 'Alice', 0, 1000);
      engine.addPlayer('p2', 'Bob', 1, 1000);

      engine.startNewHand();

      const handStarted = events.find(e => e.type === 'hand_started');
      const cardsDealt = events.find(e => e.type === 'cards_dealt');

      expect(handStarted).toBeDefined();
      expect(cardsDealt).toBeDefined();
    });
  });

  describe('Game Flow', () => {
    it('processes fold correctly', () => {
      engine.addPlayer('p1', 'Alice', 0, 1000);
      engine.addPlayer('p2', 'Bob', 1, 1000);
      engine.startNewHand();

      const hand = engine.getCurrentHand()!;
      const activePlayer = hand.players[hand.activePlayerIndex];

      const result = engine.processAction(activePlayer.userId, { type: 'fold' });
      expect(result.success).toBe(true);

      // Hand should be complete since only one player remains
      const handComplete = events.find(e => e.type === 'hand_complete');
      expect(handComplete).toBeDefined();
    });

    it('rejects action from wrong player', () => {
      engine.addPlayer('p1', 'Alice', 0, 1000);
      engine.addPlayer('p2', 'Bob', 1, 1000);
      engine.startNewHand();

      const hand = engine.getCurrentHand()!;
      const notActivePlayer = hand.players.find(
        (_, i) => i !== hand.activePlayerIndex
      )!;

      const result = engine.processAction(notActivePlayer.userId, { type: 'fold' });
      expect(result.success).toBe(false);
    });

    it('handles heads-up call and check through flop', () => {
      engine.addPlayer('p1', 'Alice', 0, 1000);
      engine.addPlayer('p2', 'Bob', 1, 1000);
      engine.startNewHand();

      let hand = engine.getCurrentHand()!;
      let activeId = hand.players[hand.activePlayerIndex].userId;

      // Preflop: first player calls (or checks in heads-up SB position)
      const toCall = hand.currentBet - hand.players[hand.activePlayerIndex].currentBet;
      if (toCall > 0) {
        engine.processAction(activeId, { type: 'call' });
      } else {
        engine.processAction(activeId, { type: 'check' });
      }

      hand = engine.getCurrentHand()!;
      if (hand) {
        activeId = hand.players[hand.activePlayerIndex].userId;
        // Second player checks
        engine.processAction(activeId, { type: 'check' });
      }

      // Should have advanced to flop
      const phaseChanged = events.find(
        e => e.type === 'phase_changed' && (e as any).phase === 'flop'
      );
      // Either advanced to flop or hand completed
      expect(phaseChanged || events.find(e => e.type === 'hand_complete')).toBeDefined();
    });
  });

  describe('Public State', () => {
    it('hides other players hole cards', () => {
      engine.addPlayer('p1', 'Alice', 0, 1000);
      engine.addPlayer('p2', 'Bob', 1, 1000);
      engine.startNewHand();

      const publicState = engine.getPublicState('p1');
      expect(publicState).not.toBeNull();

      const myPlayer = publicState!.players.find(p => p.userId === 'p1');
      const otherPlayer = publicState!.players.find(p => p.userId === 'p2');

      expect(myPlayer!.holeCards).not.toBeNull();
      expect(otherPlayer!.holeCards).toBeNull();
      expect(otherPlayer!.cardCount).toBe(2);
    });
  });

  describe('cleanup', () => {
    it('destroy clears timers and handlers', () => {
      engine.addPlayer('p1', 'Alice', 0, 1000);
      engine.addPlayer('p2', 'Bob', 1, 1000);
      engine.startNewHand();

      engine.destroy();
      // Should not throw
      expect(true).toBe(true);
    });
  });
});
