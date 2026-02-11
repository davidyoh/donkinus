import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import type { GameState, PublicHandState, Card, ShowdownResult, GameConfig, PlayerInfo } from '../types';
import {
  connectSocket,
  disconnectSocket,
  joinGame as socketJoinGame,
  leaveGame as socketLeaveGame,
  sendAction,
  requestStartHand,
  requestGameState,
  sendChatMessage as socketSendChat,
  onGameState,
  onGameStateUpdate,
  onHoleCards,
  onTurnStarted,
  onShowdown,
  onHandComplete,
  onHandStarted,
  onError,
  onPlayerJoined,
  onPlayerLeft,
  onChatMessage,
  type ChatMessage,
} from '../services/socket';

interface GameContextType {
  gameConfig: GameConfig | null;
  players: PlayerInfo[];
  hand: PublicHandState | null;
  holeCards: [Card, Card] | null;
  showdownResults: ShowdownResult[] | null;
  isMyTurn: boolean;
  validActions: string[];
  error: string | null;
  connected: boolean;
  chatMessages: ChatMessage[];
  joinGame: (gameId: string) => void;
  leaveGame: () => void;
  performAction: (action: { type: string; amount?: number }) => void;
  startHand: () => void;
  clearError: () => void;
  clearShowdown: () => void;
  sendChat: (message: string) => void;
}

const GameContext = createContext<GameContextType>({
  gameConfig: null,
  players: [],
  hand: null,
  holeCards: null,
  showdownResults: null,
  isMyTurn: false,
  validActions: [],
  error: null,
  connected: false,
  chatMessages: [],
  joinGame: () => {},
  leaveGame: () => {},
  performAction: () => {},
  startHand: () => {},
  clearError: () => {},
  clearShowdown: () => {},
  sendChat: () => {},
});

export function GameProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const [gameConfig, setGameConfig] = useState<GameConfig | null>(null);
  const [players, setPlayers] = useState<PlayerInfo[]>([]);
  const [hand, setHand] = useState<PublicHandState | null>(null);
  const [holeCards, setHoleCards] = useState<[Card, Card] | null>(null);
  const [showdownResults, setShowdownResults] = useState<ShowdownResult[] | null>(null);
  const [isMyTurn, setIsMyTurn] = useState(false);
  const [validActions, setValidActions] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const cleanupRef = useRef<Array<() => void>>([]);

  useEffect(() => {
    const socket = connectSocket();

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    return () => {
      cleanupRef.current.forEach(fn => fn());
      cleanupRef.current = [];
      disconnectSocket();
    };
  }, []);

  const joinGame = useCallback((gameId: string) => {
    // Clean up previous listeners
    cleanupRef.current.forEach(fn => fn());
    cleanupRef.current = [];

    socketJoinGame(gameId);

    const cleanups = [
      onGameState((state: GameState) => {
        setGameConfig(state.config);
        setPlayers(state.players);
        setHand(state.hand);
      }),
      onGameStateUpdate((data) => {
        setHand(data.hand);
      }),
      onHoleCards((data) => {
        setHoleCards(data.cards);
      }),
      onTurnStarted((data) => {
        setIsMyTurn(data.playerId === userId);
        setValidActions(data.validActions);
      }),
      onShowdown((data) => {
        setShowdownResults(data.results);
      }),
      onHandComplete((_data) => {
        // Request updated state after hand completes
        setTimeout(() => requestGameState(), 100);
      }),
      onHandStarted((_data) => {
        setShowdownResults(null);
        setHoleCards(null);
      }),
      onPlayerJoined((data) => {
        if (data.players) {
          setPlayers(data.players);
        }
      }),
      onPlayerLeft((_data) => {
        // Re-request full state to get updated player list
        setTimeout(() => requestGameState(), 100);
      }),
      onError((data) => {
        setError(data.message);
        setTimeout(() => setError(null), 5000);
      }),
      onChatMessage((msg) => {
        setChatMessages(prev => [...prev.slice(-199), msg]);
      }),
    ];

    cleanupRef.current = cleanups;
  }, [userId]);

  const leaveGameFn = useCallback(() => {
    socketLeaveGame();
    setGameConfig(null);
    setPlayers([]);
    setHand(null);
    setHoleCards(null);
    setShowdownResults(null);
    setIsMyTurn(false);
    setValidActions([]);
    setChatMessages([]);
  }, []);

  const performAction = useCallback((action: { type: string; amount?: number }) => {
    sendAction(action as any);
    setIsMyTurn(false);
  }, []);

  const startHand = useCallback(() => {
    requestStartHand();
  }, []);

  const clearError = useCallback(() => setError(null), []);
  const clearShowdown = useCallback(() => setShowdownResults(null), []);
  const sendChat = useCallback((message: string) => {
    socketSendChat(message);
  }, []);

  return (
    <GameContext.Provider
      value={{
        gameConfig,
        players,
        hand,
        holeCards,
        showdownResults,
        isMyTurn,
        validActions,
        error,
        connected,
        chatMessages,
        joinGame,
        leaveGame: leaveGameFn,
        performAction,
        startHand,
        clearError,
        clearShowdown,
        sendChat,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  return useContext(GameContext);
}
