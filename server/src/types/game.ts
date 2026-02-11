export const SUITS = ['s', 'h', 'd', 'c'] as const;
export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'] as const;

export type Suit = typeof SUITS[number];
export type Rank = typeof RANKS[number];

/** Card string format: "As" = Ace of spades, "Th" = Ten of hearts */
export type Card = `${Rank}${Suit}`;

export type GamePhase = 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';

export type PlayerAction =
  | { type: 'fold' }
  | { type: 'check' }
  | { type: 'call' }
  | { type: 'raise'; amount: number }
  | { type: 'all-in' };

export type PlayerStatus = 'active' | 'folded' | 'all-in' | 'sitting-out';

export interface PlayerState {
  userId: string;
  displayName: string;
  avatarUrl?: string;
  seatIndex: number;
  chipStack: number;
  currentBet: number;
  holeCards: [Card, Card] | null;
  status: PlayerStatus;
  hasActed: boolean;
  isConnected: boolean;
  lastAction?: PlayerAction;
}

export interface SidePot {
  amount: number;
  eligiblePlayerIds: string[];
}

export interface HandState {
  handNumber: number;
  phase: GamePhase;
  deck: Card[];
  communityCards: Card[];
  pot: number;
  sidePots: SidePot[];
  currentBet: number;
  minRaise: number;
  dealerIndex: number;
  smallBlindIndex: number;
  bigBlindIndex: number;
  activePlayerIndex: number;
  players: PlayerState[];
  actions: ActionRecord[];
  lastAggressor: string | null;
}

export interface ActionRecord {
  playerId: string;
  action: PlayerAction;
  phase: GamePhase;
  timestamp: number;
  potAfter: number;
}

export interface GameConfig {
  gameId: string;
  smallBlind: number;
  bigBlind: number;
  minBuyIn: number;
  maxBuyIn: number;
  maxPlayers: number;
  turnTimeoutMs: number;
}

export interface GameRoom {
  config: GameConfig;
  players: PlayerState[];
  currentHand: HandState | null;
  handNumber: number;
  isPaused: boolean;
}

/** Public game state (no hidden cards) */
export interface PublicPlayerState {
  userId: string;
  displayName: string;
  seatIndex: number;
  chipStack: number;
  currentBet: number;
  status: PlayerStatus;
  hasActed: boolean;
  isConnected: boolean;
  lastAction?: PlayerAction;
  holeCards: [Card, Card] | null; // only populated for showdown or the requesting player
  cardCount: number; // 0 or 2
}

export interface PublicHandState {
  handNumber: number;
  phase: GamePhase;
  communityCards: Card[];
  pot: number;
  sidePots: SidePot[];
  currentBet: number;
  minRaise: number;
  dealerIndex: number;
  smallBlindIndex: number;
  bigBlindIndex: number;
  activePlayerIndex: number;
  players: PublicPlayerState[];
}

export interface ShowdownResult {
  playerId: string;
  holeCards: [Card, Card];
  handDescription: string;
  handRank: number;
  isWinner: boolean;
  amountWon: number;
}
