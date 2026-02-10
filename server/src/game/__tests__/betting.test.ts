import { describe, it, expect } from 'vitest';
import {
  validateAction,
  applyAction,
  isBettingRoundComplete,
  getNextActivePlayerIndex,
  getValidActions,
  calculateSidePots,
} from '../betting.js';
import type { HandState, PlayerState, Card } from '../../types/game.js';

function createTestPlayer(overrides: Partial<PlayerState> = {}): PlayerState {
  return {
    userId: 'player1',
    displayName: 'Player 1',
    seatIndex: 0,
    chipStack: 1000,
    currentBet: 0,
    holeCards: ['As', 'Kh'] as [Card, Card],
    status: 'active',
    hasActed: false,
    isConnected: true,
    ...overrides,
  };
}

function createTestHand(overrides: Partial<HandState> = {}): HandState {
  return {
    handNumber: 1,
    phase: 'preflop',
    deck: [],
    communityCards: [],
    pot: 30,
    sidePots: [],
    currentBet: 20,
    minRaise: 20,
    dealerIndex: 0,
    smallBlindIndex: 0,
    bigBlindIndex: 1,
    activePlayerIndex: 0,
    players: [
      createTestPlayer({ userId: 'p1', seatIndex: 0, chipStack: 980, currentBet: 10 }),
      createTestPlayer({ userId: 'p2', seatIndex: 1, chipStack: 980, currentBet: 20 }),
      createTestPlayer({ userId: 'p3', seatIndex: 2, chipStack: 1000, currentBet: 0 }),
    ],
    actions: [],
    lastAggressor: null,
    ...overrides,
  };
}

describe('validateAction', () => {
  it('rejects action from wrong player', () => {
    const hand = createTestHand({ activePlayerIndex: 0 });
    const result = validateAction(hand, 'p2', { type: 'fold' });
    expect(result.valid).toBe(false);
    expect(result.error).toContain('Not your turn');
  });

  it('allows fold from active player', () => {
    const hand = createTestHand({ activePlayerIndex: 0 });
    const result = validateAction(hand, 'p1', { type: 'fold' });
    expect(result.valid).toBe(true);
  });

  it('rejects check when there is a bet to call', () => {
    const hand = createTestHand({ activePlayerIndex: 2 });
    const result = validateAction(hand, 'p3', { type: 'check' });
    expect(result.valid).toBe(false);
  });

  it('allows check when no bet to call', () => {
    const hand = createTestHand({
      activePlayerIndex: 0,
      currentBet: 0,
      players: [
        createTestPlayer({ userId: 'p1', seatIndex: 0, currentBet: 0 }),
        createTestPlayer({ userId: 'p2', seatIndex: 1, currentBet: 0 }),
      ],
    });
    const result = validateAction(hand, 'p1', { type: 'check' });
    expect(result.valid).toBe(true);
  });

  it('allows call when there is a bet', () => {
    const hand = createTestHand({ activePlayerIndex: 2 });
    const result = validateAction(hand, 'p3', { type: 'call' });
    expect(result.valid).toBe(true);
  });

  it('validates raise amount', () => {
    const hand = createTestHand({ activePlayerIndex: 2 });
    // Minimum raise to: currentBet(20) + minRaise(20) = 40
    const result = validateAction(hand, 'p3', { type: 'raise', amount: 40 });
    expect(result.valid).toBe(true);
  });

  it('rejects raise below minimum', () => {
    const hand = createTestHand({ activePlayerIndex: 2 });
    const result = validateAction(hand, 'p3', { type: 'raise', amount: 25 });
    expect(result.valid).toBe(false);
  });

  it('allows all-in', () => {
    const hand = createTestHand({ activePlayerIndex: 0 });
    const result = validateAction(hand, 'p1', { type: 'all-in' });
    expect(result.valid).toBe(true);
  });
});

describe('applyAction', () => {
  it('fold marks player as folded', () => {
    const hand = createTestHand({ activePlayerIndex: 0 });
    const updated = applyAction(hand, 'p1', { type: 'fold' });
    expect(updated.players[0].status).toBe('folded');
    expect(updated.players[0].hasActed).toBe(true);
  });

  it('call adds chips to pot', () => {
    const hand = createTestHand({ activePlayerIndex: 2 });
    const updated = applyAction(hand, 'p3', { type: 'call' });
    expect(updated.pot).toBe(50); // 30 + 20
    expect(updated.players[2].chipStack).toBe(980);
    expect(updated.players[2].currentBet).toBe(20);
  });

  it('raise updates pot and current bet', () => {
    const hand = createTestHand({ activePlayerIndex: 2 });
    const updated = applyAction(hand, 'p3', { type: 'raise', amount: 60 });
    expect(updated.pot).toBe(90); // 30 + 60
    expect(updated.currentBet).toBe(60);
    expect(updated.players[2].chipStack).toBe(940);
    // Other active players should need to act again
    expect(updated.players[0].hasActed).toBe(false);
    expect(updated.players[1].hasActed).toBe(false);
  });

  it('all-in puts all chips in pot', () => {
    const hand = createTestHand({ activePlayerIndex: 0 });
    const updated = applyAction(hand, 'p1', { type: 'all-in' });
    expect(updated.players[0].chipStack).toBe(0);
    expect(updated.players[0].status).toBe('all-in');
    expect(updated.pot).toBe(30 + 980);
  });

  it('records action in history', () => {
    const hand = createTestHand({ activePlayerIndex: 0 });
    const updated = applyAction(hand, 'p1', { type: 'fold' });
    expect(updated.actions).toHaveLength(1);
    expect(updated.actions[0].playerId).toBe('p1');
    expect(updated.actions[0].action.type).toBe('fold');
  });
});

describe('isBettingRoundComplete', () => {
  it('returns true when all players have acted and bets match', () => {
    const hand = createTestHand({
      currentBet: 20,
      players: [
        createTestPlayer({ userId: 'p1', currentBet: 20, hasActed: true }),
        createTestPlayer({ userId: 'p2', currentBet: 20, hasActed: true }),
      ],
    });
    expect(isBettingRoundComplete(hand)).toBe(true);
  });

  it('returns false when a player has not acted', () => {
    const hand = createTestHand({
      currentBet: 20,
      players: [
        createTestPlayer({ userId: 'p1', currentBet: 20, hasActed: true }),
        createTestPlayer({ userId: 'p2', currentBet: 20, hasActed: false }),
      ],
    });
    expect(isBettingRoundComplete(hand)).toBe(false);
  });

  it('returns true when only one active player remains', () => {
    const hand = createTestHand({
      players: [
        createTestPlayer({ userId: 'p1', status: 'folded' }),
        createTestPlayer({ userId: 'p2', hasActed: true }),
      ],
    });
    expect(isBettingRoundComplete(hand)).toBe(true);
  });
});

describe('getNextActivePlayerIndex', () => {
  it('finds next active player', () => {
    const players = [
      createTestPlayer({ userId: 'p1', status: 'folded' }),
      createTestPlayer({ userId: 'p2', status: 'active' }),
      createTestPlayer({ userId: 'p3', status: 'active' }),
    ];
    expect(getNextActivePlayerIndex(players, 0)).toBe(1);
  });

  it('wraps around', () => {
    const players = [
      createTestPlayer({ userId: 'p1', status: 'active' }),
      createTestPlayer({ userId: 'p2', status: 'folded' }),
      createTestPlayer({ userId: 'p3', status: 'folded' }),
    ];
    expect(getNextActivePlayerIndex(players, 1)).toBe(0);
  });

  it('returns -1 when no active players', () => {
    const players = [
      createTestPlayer({ userId: 'p1', status: 'folded' }),
      createTestPlayer({ userId: 'p2', status: 'folded' }),
    ];
    expect(getNextActivePlayerIndex(players, 0)).toBe(-1);
  });
});

describe('getValidActions', () => {
  it('includes fold always', () => {
    const hand = createTestHand({ activePlayerIndex: 0 });
    const actions = getValidActions(hand);
    expect(actions).toContain('fold');
  });

  it('includes check when no bet to call', () => {
    const hand = createTestHand({
      activePlayerIndex: 0,
      currentBet: 10,
      players: [
        createTestPlayer({ userId: 'p1', currentBet: 10 }),
        createTestPlayer({ userId: 'p2', currentBet: 10 }),
      ],
    });
    const actions = getValidActions(hand);
    expect(actions).toContain('check');
    expect(actions).not.toContain('call');
  });

  it('includes call when there is a bet to match', () => {
    const hand = createTestHand({ activePlayerIndex: 2 });
    const actions = getValidActions(hand);
    expect(actions).toContain('call');
    expect(actions).not.toContain('check');
  });
});

describe('calculateSidePots', () => {
  it('returns empty when no bets', () => {
    const players = [
      createTestPlayer({ userId: 'p1', currentBet: 0 }),
      createTestPlayer({ userId: 'p2', currentBet: 0 }),
    ];
    const { mainPot, sidePots } = calculateSidePots(players);
    expect(mainPot).toBe(0);
    expect(sidePots).toHaveLength(0);
  });

  it('handles simple case with equal bets', () => {
    const players = [
      createTestPlayer({ userId: 'p1', currentBet: 100 }),
      createTestPlayer({ userId: 'p2', currentBet: 100 }),
    ];
    const { mainPot, sidePots } = calculateSidePots(players);
    expect(mainPot).toBe(200);
    expect(sidePots).toHaveLength(0);
  });

  it('creates side pot when a player is all-in for less', () => {
    const players = [
      createTestPlayer({ userId: 'p1', currentBet: 50, status: 'all-in' }),
      createTestPlayer({ userId: 'p2', currentBet: 100 }),
      createTestPlayer({ userId: 'p3', currentBet: 100 }),
    ];
    const { mainPot, sidePots } = calculateSidePots(players);
    expect(mainPot).toBe(150); // 50 * 3
    expect(sidePots).toHaveLength(1);
    expect(sidePots[0].amount).toBe(100); // 50 * 2
    expect(sidePots[0].eligiblePlayerIds).toEqual(['p2', 'p3']);
  });
});
