import { Card, ShowdownResult, PlayerState, SidePot } from '../types/game.js';

// pokersolver uses a different card format: "As" -> "As" (same for us, but
// T -> T which pokersolver expects as "T" — it actually accepts both "10" and "T")
// Our format matches pokersolver's format already.

// We need to handle the pokersolver import carefully since it's a CommonJS module
let Hand: any;

async function loadPokersolver() {
  if (!Hand) {
    const pokersolver = await import('pokersolver');
    Hand = pokersolver.Hand;
  }
  return Hand;
}

/**
 * Convert our card format to pokersolver format.
 * Our format: "As", "Th", "2c" etc.
 * Pokersolver format: "As", "Th", "2c" — same!
 */
function toPokersolverCard(card: Card): string {
  return card;
}

export interface HandEvaluation {
  playerId: string;
  hand: any; // pokersolver Hand object
  rank: number;
  description: string;
}

/**
 * Evaluate hands for all active players and determine winners.
 */
export async function evaluateShowdown(
  players: PlayerState[],
  communityCards: Card[],
  pot: number,
  sidePots: SidePot[]
): Promise<ShowdownResult[]> {
  const HandClass = await loadPokersolver();

  // Only evaluate players who haven't folded
  const activePlayers = players.filter(p => p.status !== 'folded' && p.holeCards);

  if (activePlayers.length === 0) {
    return [];
  }

  // If only one active player, they win by default
  if (activePlayers.length === 1) {
    const winner = activePlayers[0];
    const totalPot = pot + sidePots.reduce((sum, sp) => sum + sp.amount, 0);
    return [{
      playerId: winner.userId,
      holeCards: winner.holeCards!,
      handDescription: 'Last player standing',
      handRank: 0,
      isWinner: true,
      amountWon: totalPot,
    }];
  }

  // Evaluate each player's best hand
  const evaluations: HandEvaluation[] = activePlayers.map(player => {
    const allCards = [
      ...player.holeCards!.map(toPokersolverCard),
      ...communityCards.map(toPokersolverCard),
    ];
    const hand = HandClass.solve(allCards);
    return {
      playerId: player.userId,
      hand,
      rank: hand.rank,
      description: hand.descr,
    };
  });

  // Determine winners using pokersolver's built-in comparison
  const hands = evaluations.map(e => e.hand);
  const winnerHands = HandClass.winners(hands);
  const winnerIndices = new Set(
    winnerHands.map((wh: any) => hands.indexOf(wh))
  );

  const results: ShowdownResult[] = [];

  // Handle main pot and side pots
  if (sidePots.length === 0) {
    // Simple case: no side pots
    const winnerCount = winnerIndices.size;
    const winAmount = Math.floor(pot / winnerCount);
    let remainder = pot - (winAmount * winnerCount);

    evaluations.forEach((evaluation, index) => {
      const isWinner = winnerIndices.has(index);
      let amountWon = isWinner ? winAmount : 0;

      // Give remainder to first winner (closest to dealer left)
      if (isWinner && remainder > 0) {
        amountWon += remainder;
        remainder = 0;
      }

      const player = activePlayers.find(p => p.userId === evaluation.playerId)!;
      results.push({
        playerId: evaluation.playerId,
        holeCards: player.holeCards!,
        handDescription: evaluation.description,
        handRank: evaluation.rank,
        isWinner,
        amountWon,
      });
    });
  } else {
    // Complex case: side pots
    const allPots: SidePot[] = [
      { amount: pot, eligiblePlayerIds: activePlayers.map(p => p.userId) },
      ...sidePots,
    ];

    const winnings = new Map<string, number>();
    activePlayers.forEach(p => winnings.set(p.userId, 0));

    for (const sidePot of allPots) {
      if (sidePot.amount === 0) continue;

      const eligibleEvals = evaluations.filter(e =>
        sidePot.eligiblePlayerIds.includes(e.playerId)
      );

      if (eligibleEvals.length === 0) continue;

      const eligibleHands = eligibleEvals.map(e => e.hand);
      const potWinnerHands = HandClass.winners(eligibleHands);
      const potWinnerIds = new Set<string>(
        potWinnerHands.map((wh: any) => {
          const idx = eligibleHands.indexOf(wh);
          return eligibleEvals[idx].playerId;
        })
      );

      const winnerCount = potWinnerIds.size;
      const winAmount = Math.floor(sidePot.amount / winnerCount);
      let remainder = sidePot.amount - (winAmount * winnerCount);

      for (const playerId of potWinnerIds) {
        let amount = winAmount;
        if (remainder > 0) {
          amount += remainder;
          remainder = 0;
        }
        winnings.set(playerId, (winnings.get(playerId) || 0) + amount);
      }
    }

    evaluations.forEach((evaluation) => {
      const player = activePlayers.find(p => p.userId === evaluation.playerId)!;
      const amountWon = winnings.get(evaluation.playerId) || 0;
      results.push({
        playerId: evaluation.playerId,
        holeCards: player.holeCards!,
        handDescription: evaluation.description,
        handRank: evaluation.rank,
        isWinner: amountWon > 0,
        amountWon,
      });
    });
  }

  return results;
}
