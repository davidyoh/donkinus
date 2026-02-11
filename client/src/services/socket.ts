import { io, Socket } from 'socket.io-client';
import type { GameState, PublicHandState, PlayerAction, ShowdownResult, Card, PlayerInfo } from '../types';

let socket: Socket | null = null;

export function getSocket(): Socket | null {
  return socket;
}

export function connectSocket(): Socket {
  if (socket?.connected) return socket;

  const token = localStorage.getItem('token');
  if (!token) throw new Error('No auth token');

  socket = io({
    auth: { token },
    transports: ['websocket', 'polling'],
  });

  socket.on('connect', () => {
    console.log('Socket connected');
  });

  socket.on('connect_error', (err) => {
    console.error('Socket connection error:', err.message);
  });

  socket.on('disconnect', (reason) => {
    console.log('Socket disconnected:', reason);
  });

  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function joinGame(gameId: string): void {
  socket?.emit('joinGame', { gameId });
}

export function leaveGame(): void {
  socket?.emit('leaveGame');
}

export function sendAction(action: PlayerAction): void {
  socket?.emit('playerAction', { action });
}

export function requestStartHand(): void {
  socket?.emit('startHand');
}

export function requestGameState(): void {
  socket?.emit('requestGameState');
}

// Event listener helpers
export type GameStateHandler = (state: GameState) => void;
export type HandStateHandler = (data: { hand: PublicHandState | null }) => void;
export type HoleCardsHandler = (data: { cards: [Card, Card] }) => void;
export type CommunityCardsHandler = (data: { cards: Card[]; phase: string }) => void;
export type ActionHandler = (data: { playerId: string; action: PlayerAction }) => void;
export type TurnHandler = (data: { playerId: string; validActions: string[] }) => void;
export type ShowdownHandler = (data: { results: ShowdownResult[] }) => void;
export type HandCompleteHandler = (data: { results: ShowdownResult[] }) => void;
export type ErrorHandler = (data: { message: string }) => void;

export function onGameState(handler: GameStateHandler): () => void {
  socket?.on('gameState', handler);
  return () => { socket?.off('gameState', handler); };
}

export function onGameStateUpdate(handler: HandStateHandler): () => void {
  socket?.on('gameStateUpdate', handler);
  return () => { socket?.off('gameStateUpdate', handler); };
}

export function onHoleCards(handler: HoleCardsHandler): () => void {
  socket?.on('holeCards', handler);
  return () => { socket?.off('holeCards', handler); };
}

export function onCommunityCards(handler: CommunityCardsHandler): () => void {
  socket?.on('communityCards', handler);
  return () => { socket?.off('communityCards', handler); };
}

export function onPlayerAction(handler: ActionHandler): () => void {
  socket?.on('playerAction', handler);
  return () => { socket?.off('playerAction', handler); };
}

export function onTurnStarted(handler: TurnHandler): () => void {
  socket?.on('turnStarted', handler);
  return () => { socket?.off('turnStarted', handler); };
}

export function onShowdown(handler: ShowdownHandler): () => void {
  socket?.on('showdown', handler);
  return () => { socket?.off('showdown', handler); };
}

export function onHandComplete(handler: HandCompleteHandler): () => void {
  socket?.on('handComplete', handler);
  return () => { socket?.off('handComplete', handler); };
}

export function onHandStarted(handler: (data: { handNumber: number }) => void): () => void {
  socket?.on('handStarted', handler);
  return () => { socket?.off('handStarted', handler); };
}

export type PlayerJoinedHandler = (data: { userId: string; players: PlayerInfo[] }) => void;

export function onPlayerJoined(handler: PlayerJoinedHandler): () => void {
  socket?.on('playerJoined', handler);
  return () => { socket?.off('playerJoined', handler); };
}

export function onPlayerLeft(handler: (data: { userId: string }) => void): () => void {
  socket?.on('playerLeft', handler);
  socket?.on('playerDisconnected', handler);
  return () => {
    socket?.off('playerLeft', handler);
    socket?.off('playerDisconnected', handler);
  };
}

// ─── Chat ──────────────────────────────────────────────

export interface ChatMessage {
  userId: string;
  displayName: string;
  message: string;
  timestamp: number;
}

export function sendChatMessage(message: string): void {
  socket?.emit('chatMessage', { message });
}

export function onChatMessage(handler: (data: ChatMessage) => void): () => void {
  socket?.on('chatMessage', handler);
  return () => { socket?.off('chatMessage', handler); };
}

export function onError(handler: ErrorHandler): () => void {
  socket?.on('error', handler);
  socket?.on('actionError', handler);
  return () => {
    socket?.off('error', handler);
    socket?.off('actionError', handler);
  };
}
