import { PlayerState, PlayerAction, HandState, SidePot } from '../types/game.js';

export interface ActionValidation {
  valid: boolean;
  error?: string;
}

/**
 * Get the list of valid actions for the current active player.
 */
export function getValidActions(hand: HandState): PlayerAction['type'][] {
  const player = hand.players[hand.activePlayerIndex];
  if (!player || player.status !== 'active') return [];

  const actions: PlayerAction['type'][] = ['fold'];
  const toCall = hand.currentBet - player.currentBet;

  if (toCall === 0) {
    actions.push('check');
  } else {
    actions.push('call');
  }

  // Can raise if they have enough chips (more than just calling)
  const callAmount = Math.min(toCall, player.chipStack);
  if (player.chipStack > callAmount) {
    actions.push('raise');
  }

  // All-in is always available if player has chips
  if (player.chipStack > 0) {
    actions.push('all-in');
  }

  return actions;
}

/**
 * Validate a player action against the current hand state.
 */
export function validateAction(
  hand: HandState,
  playerId: string,
  action: PlayerAction
): ActionValidation {
  const playerIndex = hand.players.findIndex(p => p.userId === playerId);
  if (playerIndex === -1) {
    return { valid: false, error: 'Player not found in hand' };
  }

  if (playerIndex !== hand.activePlayerIndex) {
    return { valid: false, error: 'Not your turn' };
  }

  const player = hand.players[playerIndex];
  if (player.status !== 'active') {
    return { valid: false, error: 'Player is not active' };
  }

  const toCall = hand.currentBet - player.currentBet;

  switch (action.type) {
    case 'fold':
      return { valid: true };

    case 'check':
      if (toCall > 0) {
        return { valid: false, error: 'Cannot check, must call or fold' };
      }
      return { valid: true };

    case 'call':
      if (toCall === 0) {
        return { valid: false, error: 'Nothing to call, use check instead' };
      }
      if (player.chipStack === 0) {
        return { valid: false, error: 'No chips to call with' };
      }
      return { valid: true };

    case 'raise': {
      if (!action.amount || action.amount <= 0) {
        return { valid: false, error: 'Raise amount must be positive' };
      }
      const totalBet = action.amount;
      const raiseSize = totalBet - hand.currentBet;

      if (raiseSize < hand.minRaise && totalBet < player.chipStack + player.currentBet) {
        return {
          valid: false,
          error: `Minimum raise is ${hand.minRaise}. Raise to at least ${hand.currentBet + hand.minRaise}`,
        };
      }

      const chipsNeeded = totalBet - player.currentBet;
      if (chipsNeeded > player.chipStack) {
        return { valid: false, error: 'Not enough chips. Use all-in instead' };
      }
      if (chipsNeeded <= toCall) {
        return { valid: false, error: 'Raise must be more than a call' };
      }
      return { valid: true };
    }

    case 'all-in':
      if (player.chipStack === 0) {
        return { valid: false, error: 'No chips to go all-in with' };
      }
      return { valid: true };

    default:
      return { valid: false, error: 'Unknown action type' };
  }
}

/**
 * Apply a player action to the hand state. Returns updated hand state.
 */
export function applyAction(
  hand: HandState,
  playerId: string,
  action: PlayerAction
): HandState {
  const updated = structuredClone(hand);
  const playerIndex = updated.players.findIndex(p => p.userId === playerId);
  const player = updated.players[playerIndex];

  switch (action.type) {
    case 'fold':
      player.status = 'folded';
      player.lastAction = action;
      player.hasActed = true;
      break;

    case 'check':
      player.lastAction = action;
      player.hasActed = true;
      break;

    case 'call': {
      const toCall = Math.min(updated.currentBet - player.currentBet, player.chipStack);
      player.chipStack -= toCall;
      player.currentBet += toCall;
      updated.pot += toCall;
      player.lastAction = action;
      player.hasActed = true;

      if (player.chipStack === 0) {
        player.status = 'all-in';
      }
      break;
    }

    case 'raise': {
      const totalBet = action.amount;
      const chipsNeeded = totalBet - player.currentBet;
      const raiseSize = totalBet - updated.currentBet;

      player.chipStack -= chipsNeeded;
      updated.pot += chipsNeeded;
      player.currentBet = totalBet;
      updated.currentBet = totalBet;
      updated.minRaise = raiseSize;
      updated.lastAggressor = playerId;

      player.lastAction = action;
      player.hasActed = true;

      // Reset hasActed for all other active players (they need to act again)
      for (const p of updated.players) {
        if (p.userId !== playerId && p.status === 'active') {
          p.hasActed = false;
        }
      }

      if (player.chipStack === 0) {
        player.status = 'all-in';
      }
      break;
    }

    case 'all-in': {
      const allInAmount = player.chipStack;
      const newBet = player.currentBet + allInAmount;

      if (newBet > updated.currentBet) {
        const raiseSize = newBet - updated.currentBet;
        // Only reset other players if this is a full raise
        if (raiseSize >= updated.minRaise) {
          updated.minRaise = raiseSize;
          for (const p of updated.players) {
            if (p.userId !== playerId && p.status === 'active') {
              p.hasActed = false;
            }
          }
        }
        updated.currentBet = newBet;
        updated.lastAggressor = playerId;
      }

      updated.pot += allInAmount;
      player.currentBet += allInAmount;
      player.chipStack = 0;
      player.status = 'all-in';
      player.lastAction = action;
      player.hasActed = true;
      break;
    }
  }

  // Record action
  updated.actions.push({
    playerId,
    action,
    phase: updated.phase,
    timestamp: Date.now(),
    potAfter: updated.pot,
  });

  return updated;
}

/**
 * Calculate side pots when there are all-in players.
 */
export function calculateSidePots(players: PlayerState[]): { mainPot: number; sidePots: SidePot[] } {
  const activePlayers = players.filter(p => p.status !== 'folded' && p.currentBet > 0);
  if (activePlayers.length === 0) {
    return { mainPot: 0, sidePots: [] };
  }

  // Sort by current bet amount
  const sorted = [...activePlayers].sort((a, b) => a.currentBet - b.currentBet);
  const sidePots: SidePot[] = [];
  let previousBet = 0;

  for (let i = 0; i < sorted.length; i++) {
    const currentBet = sorted[i].currentBet;
    if (currentBet <= previousBet) continue;

    const betLevel = currentBet - previousBet;
    const eligiblePlayers = sorted.slice(i).map(p => p.userId);

    // Also include folded players' contributions at this level
    let potAmount = 0;
    for (const p of players) {
      if (p.currentBet > previousBet) {
        potAmount += Math.min(betLevel, p.currentBet - previousBet);
      }
    }

    if (potAmount > 0) {
      sidePots.push({
        amount: potAmount,
        eligiblePlayerIds: eligiblePlayers,
      });
    }

    previousBet = currentBet;
  }

  // The main pot is the first side pot (everyone is eligible)
  const mainPot = sidePots.length > 0 ? sidePots[0].amount : 0;
  const remainingSidePots = sidePots.slice(1);

  return { mainPot, sidePots: remainingSidePots };
}

/**
 * Check if the betting round is complete.
 */
export function isBettingRoundComplete(hand: HandState): boolean {
  const activePlayers = hand.players.filter(p => p.status === 'active');

  // If only one active player left, round is complete
  if (activePlayers.length <= 1) {
    return true;
  }

  // All active players must have acted
  if (!activePlayers.every(p => p.hasActed)) {
    return false;
  }

  // All active players must have the same bet (or be all-in)
  const nonAllInActive = hand.players.filter(p => p.status === 'active');
  if (nonAllInActive.length === 0) {
    return true;
  }

  const targetBet = hand.currentBet;
  return nonAllInActive.every(p => p.currentBet === targetBet);
}

/**
 * Get the next active player index (skipping folded/all-in players).
 */
export function getNextActivePlayerIndex(
  players: PlayerState[],
  currentIndex: number
): number {
  const count = players.length;
  let nextIndex = (currentIndex + 1) % count;
  let checked = 0;

  while (checked < count) {
    if (players[nextIndex].status === 'active') {
      return nextIndex;
    }
    nextIndex = (nextIndex + 1) % count;
    checked++;
  }

  return -1; // No active players
}
