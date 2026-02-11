export type Suit = 's' | 'h' | 'd' | 'c';
export type Rank = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'T' | 'J' | 'Q' | 'K' | 'A';
export type Card = `${Rank}${Suit}`;

export type GamePhase = 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';
export type PlayerStatus = 'active' | 'folded' | 'all-in' | 'sitting-out';

export interface PlayerAction {
  type: 'fold' | 'check' | 'call' | 'raise' | 'all-in';
  amount?: number;
}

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
  holeCards: [Card, Card] | null;
  cardCount: number;
}

export interface SidePot {
  amount: number;
  eligiblePlayerIds: string[];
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

export interface GameConfig {
  gameId: string;
  smallBlind: number;
  bigBlind: number;
  minBuyIn: number;
  maxBuyIn: number;
  maxPlayers: number;
  turnTimeoutMs: number;
}

export interface PlayerInfo {
  userId: string;
  displayName: string;
  avatarUrl?: string;
  seatIndex: number;
  chipStack: number;
  isConnected: boolean;
}

export interface GameState {
  config: GameConfig;
  players: PlayerInfo[];
  hand: PublicHandState | null;
}

export interface ShowdownResult {
  playerId: string;
  holeCards: [Card, Card];
  handDescription: string;
  handRank: number;
  isWinner: boolean;
  amountWon: number;
}

export interface User {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
}

export interface GameSummary {
  id: string;
  name: string;
  status: string;
  smallBlind: number;
  bigBlind: number;
  maxPlayers: number;
  inviteCode: string;
  admin: { id: string; displayName: string };
  _count?: { players: number };
  players?: Array<{
    user: { id: string; displayName: string };
    seatIndex: number;
    chipStack: number;
  }>;
}
