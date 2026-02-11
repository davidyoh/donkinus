import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useGame } from '../context/GameContext';
import { getGame } from '../services/api';
import PokerTable from '../components/game/PokerTable';
import ActionPanel from '../components/game/ActionPanel';
import GameInfo from '../components/game/GameInfo';
import ShowdownOverlay from '../components/game/ShowdownOverlay';
import ChatSidebar from '../components/game/ChatSidebar';
import type { GameSummary } from '../types';

export default function GamePage() {
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    joinGame,
    leaveGame,
    hand,
    holeCards,
    gameConfig,
    players,
    isMyTurn,
    validActions,
    showdownResults,
    error,
    connected,
    performAction,
    startHand,
    clearShowdown,
    chatMessages,
    sendChat,
  } = useGame();

  const [gameInfo, setGameInfo] = useState<GameSummary | null>(null);
  const [loadingInfo, setLoadingInfo] = useState(true);

  useEffect(() => {
    if (!gameId) return;

    getGame(gameId)
      .then(setGameInfo)
      .catch(() => navigate('/'))
      .finally(() => setLoadingInfo(false));
  }, [gameId, navigate]);

  useEffect(() => {
    if (gameId && connected) {
      joinGame(gameId);
    }
    return () => {
      leaveGame();
    };
  }, [gameId, connected, joinGame, leaveGame]);

  if (loadingInfo) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl text-gray-400">Loading game...</div>
      </div>
    );
  }

  const isAdmin = gameInfo?.admin.id === user?.id;
  const canStartHand = !hand && players.length >= 2;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar */}
      <header className="bg-gray-800 border-b border-gray-700 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/')} className="text-gray-400 hover:text-white">
            &larr; Lobby
          </button>
          <h1 className="font-semibold">{gameInfo?.name || 'Poker Game'}</h1>
          <span className={`text-xs px-2 py-0.5 rounded ${connected ? 'bg-emerald-600' : 'bg-red-600'}`}>
            {connected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
        <GameInfo
          config={gameConfig}
          playerCount={players.length}
          inviteCode={gameInfo?.inviteCode}
        />
      </header>

      {/* Error Toast */}
      {error && (
        <div className="bg-red-600 text-white text-center py-2 text-sm">
          {error}
        </div>
      )}

      {/* Main Game Area with Chat */}
      <div className="flex-1 flex overflow-hidden">
        {/* Chat Sidebar */}
        <div className="w-64 flex-shrink-0 hidden md:flex">
          <ChatSidebar
            messages={chatMessages}
            currentUserId={user?.id || ''}
            onSend={sendChat}
          />
        </div>

        {/* Table Area */}
        <div className="flex-1 relative overflow-hidden">
          <PokerTable
            hand={hand}
            holeCards={holeCards}
            players={players}
            currentUserId={user?.id || ''}
          />

          {/* Showdown overlay */}
          {showdownResults && (
            <ShowdownOverlay
              results={showdownResults}
              onClose={clearShowdown}
            />
          )}
        </div>
      </div>

      {/* Bottom Action Panel */}
      <div className="bg-gray-800 border-t border-gray-700 p-4">
        {hand ? (
          <ActionPanel
            isMyTurn={isMyTurn}
            validActions={validActions}
            currentBet={hand.currentBet}
            myCurrentBet={hand.players.find(p => p.userId === user?.id)?.currentBet || 0}
            myChipStack={hand.players.find(p => p.userId === user?.id)?.chipStack || 0}
            minRaise={hand.minRaise}
            bigBlind={gameConfig?.bigBlind || 20}
            pot={hand.pot}
            onAction={performAction}
          />
        ) : (
          <div className="text-center">
            {canStartHand ? (
              <button onClick={startHand} className="btn-primary text-lg px-8 py-3">
                Deal New Hand
              </button>
            ) : (
              <p className="text-gray-400">
                {players.length < 2
                  ? 'Waiting for more players to join...'
                  : 'Waiting for hand to start...'}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
