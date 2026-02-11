import {
  Card,
  GameConfig,
  GameRoom,
  HandState,
  PlayerState,
  PlayerAction,
  PublicHandState,
  PublicPlayerState,
  ShowdownResult,
  GamePhase,
  SidePot,
} from '../types/game.js';
import { createDeck, shuffleDeck, dealCards, burnCard } from './deck.js';
import { evaluateShowdown } from './evaluator.js';
import {
  validateAction,
  applyAction,
  isBettingRoundComplete,
  getNextActivePlayerIndex,
  getValidActions,
  calculateSidePots,
} from './betting.js';

export type GameEvent =
  | { type: 'hand_started'; handNumber: number }
  | { type: 'cards_dealt'; playerCards: Map<string, [Card, Card]> }
  | { type: 'community_cards'; cards: Card[]; phase: GamePhase }
  | { type: 'player_action'; playerId: string; action: PlayerAction }
  | { type: 'phase_changed'; phase: GamePhase }
  | { type: 'turn_started'; playerId: string; validActions: PlayerAction['type'][] }
  | { type: 'showdown'; results: ShowdownResult[] }
  | { type: 'hand_complete'; results: ShowdownResult[] }
  | { type: 'pot_updated'; pot: number }
  | { type: 'player_timeout'; playerId: string };

export type EventHandler = (event: GameEvent) => void;

export class GameEngine {
  private room: GameRoom;
  private eventHandlers: EventHandler[] = [];
  private turnTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(config: GameConfig) {
    this.room = {
      config,
      players: [],
      currentHand: null,
      handNumber: 0,
      isPaused: false,
    };
  }

  // ─── Event System ───────────────────────────────────────────

  onEvent(handler: EventHandler): void {
    this.eventHandlers.push(handler);
  }

  private emit(event: GameEvent): void {
    for (const handler of this.eventHandlers) {
      handler(event);
    }
  }

  // ─── Player Management ──────────────────────────────────────

  addPlayer(userId: string, displayName: string, seatIndex: number, chipStack: number, avatarUrl?: string): boolean {
    if (this.room.players.length >= this.room.config.maxPlayers) return false;
    if (this.room.players.some(p => p.seatIndex === seatIndex)) return false;
    if (this.room.players.some(p => p.userId === userId)) return false;
    if (chipStack < this.room.config.minBuyIn || chipStack > this.room.config.maxBuyIn) return false;

    this.room.players.push({
      userId,
      displayName,
      avatarUrl,
      seatIndex,
      chipStack,
      currentBet: 0,
      holeCards: null,
      status: 'active',
      hasActed: false,
      isConnected: true,
    });

    // Sort players by seat index
    this.room.players.sort((a, b) => a.seatIndex - b.seatIndex);
    return true;
  }

  removePlayer(userId: string): boolean {
    const index = this.room.players.findIndex(p => p.userId === userId);
    if (index === -1) return false;

    // If in a hand, mark as folded
    if (this.room.currentHand) {
      const handPlayer = this.room.currentHand.players.find(p => p.userId === userId);
      if (handPlayer && handPlayer.status === 'active') {
        handPlayer.status = 'folded';
      }
    }

    this.room.players.splice(index, 1);
    return true;
  }

  setPlayerConnected(userId: string, connected: boolean): void {
    const player = this.room.players.find(p => p.userId === userId);
    if (player) {
      player.isConnected = connected;
    }
    if (this.room.currentHand) {
      const handPlayer = this.room.currentHand.players.find(p => p.userId === userId);
      if (handPlayer) {
        handPlayer.isConnected = connected;
      }
    }
  }

  getPlayers(): PlayerState[] {
    return [...this.room.players];
  }

  // ─── Hand Management ────────────────────────────────────────

  canStartHand(): boolean {
    const activePlayers = this.room.players.filter(
      p => p.chipStack > 0 && p.isConnected
    );
    return activePlayers.length >= 2 && !this.room.currentHand;
  }

  startNewHand(): HandState | null {
    if (!this.canStartHand()) return null;

    this.room.handNumber++;

    // Get players who can participate
    const eligiblePlayers = this.room.players.filter(
      p => p.chipStack > 0 && p.isConnected
    );

    if (eligiblePlayers.length < 2) return null;

    // Determine positions
    const dealerIndex = this.room.handNumber === 1
      ? 0
      : this.getNextDealerIndex();

    const playerCount = eligiblePlayers.length;
    let smallBlindIndex: number;
    let bigBlindIndex: number;

    if (playerCount === 2) {
      // Heads-up: dealer is small blind
      smallBlindIndex = dealerIndex;
      bigBlindIndex = (dealerIndex + 1) % playerCount;
    } else {
      smallBlindIndex = (dealerIndex + 1) % playerCount;
      bigBlindIndex = (dealerIndex + 2) % playerCount;
    }

    // Create and shuffle deck
    const deck = shuffleDeck(createDeck());

    // Initialize player hand states
    const handPlayers: PlayerState[] = eligiblePlayers.map(p => ({
      ...p,
      currentBet: 0,
      holeCards: null,
      status: 'active' as const,
      hasActed: false,
      lastAction: undefined,
    }));

    // Post blinds
    const sb = this.room.config.smallBlind;
    const bb = this.room.config.bigBlind;

    const sbPlayer = handPlayers[smallBlindIndex];
    const sbAmount = Math.min(sb, sbPlayer.chipStack);
    sbPlayer.chipStack -= sbAmount;
    sbPlayer.currentBet = sbAmount;

    const bbPlayer = handPlayers[bigBlindIndex];
    const bbAmount = Math.min(bb, bbPlayer.chipStack);
    bbPlayer.chipStack -= bbAmount;
    bbPlayer.currentBet = bbAmount;

    if (sbPlayer.chipStack === 0) sbPlayer.status = 'all-in';
    if (bbPlayer.chipStack === 0) bbPlayer.status = 'all-in';

    const pot = sbAmount + bbAmount;

    // Determine first to act preflop
    let firstToAct: number;
    if (playerCount === 2) {
      firstToAct = dealerIndex; // In heads-up, dealer/SB acts first preflop
    } else {
      firstToAct = (bigBlindIndex + 1) % playerCount;
    }

    // Make sure first to act is an active player
    if (handPlayers[firstToAct].status !== 'active') {
      firstToAct = getNextActivePlayerIndex(handPlayers, firstToAct);
    }

    const hand: HandState = {
      handNumber: this.room.handNumber,
      phase: 'preflop',
      deck,
      communityCards: [],
      pot,
      sidePots: [],
      currentBet: bb,
      minRaise: bb,
      dealerIndex,
      smallBlindIndex,
      bigBlindIndex,
      activePlayerIndex: firstToAct,
      players: handPlayers,
      actions: [],
      lastAggressor: null,
    };

    // Deal hole cards
    const playerCards = new Map<string, [Card, Card]>();
    for (const player of hand.players) {
      const cards = dealCards(hand.deck, 2) as [Card, Card];
      player.holeCards = cards;
      playerCards.set(player.userId, cards);
    }

    this.room.currentHand = hand;

    // Emit events
    this.emit({ type: 'hand_started', handNumber: hand.handNumber });
    this.emit({ type: 'cards_dealt', playerCards });
    this.emit({
      type: 'turn_started',
      playerId: hand.players[hand.activePlayerIndex].userId,
      validActions: getValidActions(hand),
    });

    // Start turn timer
    this.startTurnTimer();

    return hand;
  }

  private getNextDealerIndex(): number {
    const prevHand = this.room.currentHand;
    if (!prevHand) return 0;

    const currentDealer = prevHand.dealerIndex;
    const eligiblePlayers = this.room.players.filter(
      p => p.chipStack > 0 && p.isConnected
    );

    if (eligiblePlayers.length === 0) return 0;

    return (currentDealer + 1) % eligiblePlayers.length;
  }

  // ─── Action Processing ──────────────────────────────────────

  processAction(playerId: string, action: PlayerAction): { success: boolean; error?: string } {
    const hand = this.room.currentHand;
    if (!hand) {
      return { success: false, error: 'No active hand' };
    }

    // Validate
    const validation = validateAction(hand, playerId, action);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    // Clear turn timer
    this.clearTurnTimer();

    // Apply action
    this.room.currentHand = applyAction(hand, playerId, action);

    this.emit({
      type: 'player_action',
      playerId,
      action,
    });

    this.emit({
      type: 'pot_updated',
      pot: this.room.currentHand.pot,
    });

    // Check if hand should continue
    this.advanceGameState();

    return { success: true };
  }

  private advanceGameState(): void {
    const hand = this.room.currentHand;
    if (!hand) return;

    // Check if only one player remains
    const nonFolded = hand.players.filter(p => p.status !== 'folded');
    if (nonFolded.length === 1) {
      this.resolveHand();
      return;
    }

    // Check if betting round is complete
    if (isBettingRoundComplete(hand)) {
      // Check if all remaining players are all-in (or only one active player)
      const activePlayers = hand.players.filter(p => p.status === 'active');
      if (activePlayers.length <= 1) {
        // Deal remaining community cards and go to showdown
        this.dealRemainingCards();
        return;
      }

      this.advancePhase();
    } else {
      // Move to next player
      const nextIndex = getNextActivePlayerIndex(hand.players, hand.activePlayerIndex);
      if (nextIndex === -1) {
        this.dealRemainingCards();
        return;
      }

      hand.activePlayerIndex = nextIndex;

      this.emit({
        type: 'turn_started',
        playerId: hand.players[nextIndex].userId,
        validActions: getValidActions(hand),
      });

      this.startTurnTimer();
    }
  }

  private advancePhase(): void {
    const hand = this.room.currentHand;
    if (!hand) return;

    // Calculate side pots before resetting bets
    const { mainPot, sidePots } = calculateSidePots(hand.players);
    if (sidePots.length > 0) {
      hand.sidePots = sidePots;
    }

    // Reset for new betting round
    for (const player of hand.players) {
      player.currentBet = 0;
      player.hasActed = false;
      player.lastAction = undefined;
    }
    hand.currentBet = 0;
    hand.minRaise = this.room.config.bigBlind;
    hand.lastAggressor = null;

    const nextPhase = this.getNextPhase(hand.phase);
    if (!nextPhase) {
      this.resolveHand();
      return;
    }

    hand.phase = nextPhase;

    // Deal community cards
    switch (nextPhase) {
      case 'flop':
        burnCard(hand.deck);
        hand.communityCards.push(...dealCards(hand.deck, 3));
        break;
      case 'turn':
        burnCard(hand.deck);
        hand.communityCards.push(...dealCards(hand.deck, 1));
        break;
      case 'river':
        burnCard(hand.deck);
        hand.communityCards.push(...dealCards(hand.deck, 1));
        break;
      case 'showdown':
        this.resolveHand();
        return;
    }

    this.emit({
      type: 'community_cards',
      cards: [...hand.communityCards],
      phase: nextPhase,
    });

    this.emit({ type: 'phase_changed', phase: nextPhase });

    // First to act post-flop: first active player after dealer
    const firstToAct = getNextActivePlayerIndex(hand.players, hand.dealerIndex);
    if (firstToAct === -1) {
      this.resolveHand();
      return;
    }

    hand.activePlayerIndex = firstToAct;

    this.emit({
      type: 'turn_started',
      playerId: hand.players[firstToAct].userId,
      validActions: getValidActions(hand),
    });

    this.startTurnTimer();
  }

  private dealRemainingCards(): void {
    const hand = this.room.currentHand;
    if (!hand) return;

    // Deal remaining community cards without betting
    while (hand.communityCards.length < 5) {
      burnCard(hand.deck);
      const cardsNeeded = hand.communityCards.length === 0 ? 3 : 1;
      hand.communityCards.push(...dealCards(hand.deck, cardsNeeded));

      const newPhase = hand.communityCards.length === 3 ? 'flop'
        : hand.communityCards.length === 4 ? 'turn' : 'river';
      hand.phase = newPhase;

      this.emit({
        type: 'community_cards',
        cards: [...hand.communityCards],
        phase: newPhase,
      });
    }

    hand.phase = 'showdown';
    this.resolveHand();
  }

  private getNextPhase(current: GamePhase): GamePhase | null {
    switch (current) {
      case 'preflop': return 'flop';
      case 'flop': return 'turn';
      case 'turn': return 'river';
      case 'river': return 'showdown';
      case 'showdown': return null;
    }
  }

  private resolveHand(): void {
    const hand = this.room.currentHand;
    if (!hand) return;

    // Calculate final side pots
    const { mainPot, sidePots } = calculateSidePots(hand.players);
    if (sidePots.length > 0) {
      hand.sidePots = sidePots;
    }

    // Check if only one player remains (fold win) — handle synchronously
    const nonFolded = hand.players.filter(p => p.status !== 'folded');
    if (nonFolded.length === 1) {
      const winner = nonFolded[0];
      const totalPot = hand.pot + hand.sidePots.reduce((sum, sp) => sum + sp.amount, 0);
      const results: ShowdownResult[] = [{
        playerId: winner.userId,
        holeCards: winner.holeCards || ['As', 'Kh'] as [Card, Card],
        handDescription: 'Last player standing',
        handRank: 0,
        isWinner: true,
        amountWon: totalPot,
      }];

      winner.chipStack += totalPot;
      this.syncChipStacks(hand);
      this.emit({ type: 'showdown', results });
      this.emit({ type: 'hand_complete', results });
      this.room.currentHand = null;
      this.clearTurnTimer();
      return;
    }

    // Multiple players remain — need async hand evaluation
    this.resolveShowdownAsync(hand, sidePots);
  }

  private async resolveShowdownAsync(hand: HandState, sidePots: SidePot[]): Promise<void> {
    // Evaluate hands
    const results = await evaluateShowdown(
      hand.players,
      hand.communityCards,
      hand.pot,
      hand.sidePots
    );

    // Award chips
    for (const result of results) {
      if (result.amountWon > 0) {
        const player = hand.players.find(p => p.userId === result.playerId);
        if (player) {
          player.chipStack += result.amountWon;
        }
      }
    }

    this.syncChipStacks(hand);
    this.emit({ type: 'showdown', results });
    this.emit({ type: 'hand_complete', results });
    this.room.currentHand = null;
    this.clearTurnTimer();
  }

  private syncChipStacks(hand: HandState): void {
    for (const handPlayer of hand.players) {
      const roomPlayer = this.room.players.find(p => p.userId === handPlayer.userId);
      if (roomPlayer) {
        roomPlayer.chipStack = handPlayer.chipStack;
      }
    }
  }

  // ─── Timer Management ───────────────────────────────────────

  private startTurnTimer(): void {
    this.clearTurnTimer();
    const hand = this.room.currentHand;
    if (!hand) return;

    const activePlayer = hand.players[hand.activePlayerIndex];
    if (!activePlayer) return;

    this.turnTimer = setTimeout(() => {
      this.handleTimeout(activePlayer.userId);
    }, this.room.config.turnTimeoutMs);
  }

  private clearTurnTimer(): void {
    if (this.turnTimer) {
      clearTimeout(this.turnTimer);
      this.turnTimer = null;
    }
  }

  private handleTimeout(playerId: string): void {
    const hand = this.room.currentHand;
    if (!hand) return;

    this.emit({ type: 'player_timeout', playerId });

    // Auto-fold or check on timeout
    const toCall = hand.currentBet - (hand.players.find(p => p.userId === playerId)?.currentBet || 0);
    const action: PlayerAction = toCall > 0 ? { type: 'fold' } : { type: 'check' };
    this.processAction(playerId, action);
  }

  // ─── State Queries ──────────────────────────────────────────

  getCurrentHand(): HandState | null {
    return this.room.currentHand;
  }

  getConfig(): GameConfig {
    return { ...this.room.config };
  }

  getRoom(): GameRoom {
    return {
      ...this.room,
      currentHand: this.room.currentHand ? { ...this.room.currentHand } : null,
    };
  }

  /**
   * Get the public game state for a specific player (hides other players' hole cards).
   */
  getPublicState(requestingPlayerId?: string): PublicHandState | null {
    const hand = this.room.currentHand;
    if (!hand) return null;

    const publicPlayers: PublicPlayerState[] = hand.players.map(p => ({
      userId: p.userId,
      displayName: p.displayName,
      seatIndex: p.seatIndex,
      chipStack: p.chipStack,
      currentBet: p.currentBet,
      status: p.status,
      hasActed: p.hasActed,
      isConnected: p.isConnected,
      lastAction: p.lastAction,
      holeCards:
        (p.userId === requestingPlayerId || hand.phase === 'showdown')
          ? p.holeCards
          : null,
      cardCount: p.holeCards ? 2 : 0,
    }));

    return {
      handNumber: hand.handNumber,
      phase: hand.phase,
      communityCards: [...hand.communityCards],
      pot: hand.pot,
      sidePots: [...hand.sidePots],
      currentBet: hand.currentBet,
      minRaise: hand.minRaise,
      dealerIndex: hand.dealerIndex,
      smallBlindIndex: hand.smallBlindIndex,
      bigBlindIndex: hand.bigBlindIndex,
      activePlayerIndex: hand.activePlayerIndex,
      players: publicPlayers,
    };
  }

  /**
   * Get the hand history data for storage.
   */
  getHandHistoryData(): {
    handNumber: number;
    communityCards: Card[];
    playerStates: any;
    actions: any;
  } | null {
    const hand = this.room.currentHand;
    if (!hand) return null;

    return {
      handNumber: hand.handNumber,
      communityCards: [...hand.communityCards],
      playerStates: hand.players.map(p => ({
        userId: p.userId,
        displayName: p.displayName,
        seatIndex: p.seatIndex,
        startingChips: p.chipStack + p.currentBet,
        holeCards: p.holeCards,
      })),
      actions: [...hand.actions],
    };
  }

  destroy(): void {
    this.clearTurnTimer();
    this.eventHandlers = [];
  }
}
