import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getMyGames, createGame, joinGame } from '../services/api';
import type { GameSummary } from '../types';
import CreateGameModal from '../components/lobby/CreateGameModal';
import JoinGameModal from '../components/lobby/JoinGameModal';

export default function LobbyPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [games, setGames] = useState<GameSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);

  useEffect(() => {
    loadGames();
  }, []);

  async function loadGames() {
    try {
      const data = await getMyGames();
      setGames(data);
    } catch (err) {
      console.error('Failed to load games:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateGame(params: {
    name: string;
    smallBlind: number;
    bigBlind: number;
    minBuyIn: number;
    maxBuyIn: number;
    maxPlayers: number;
    turnTimeoutMs: number;
  }) {
    const game = await createGame(params);
    setShowCreate(false);
    navigate(`/game/${game.id}`);
  }

  async function handleJoinGame(inviteCode: string, buyIn: number, seatIndex: number) {
    const { gameId } = await joinGame(inviteCode, buyIn, seatIndex);
    setShowJoin(false);
    navigate(`/game/${gameId}`);
  }

  return (
    <div className="min-h-screen p-4 max-w-4xl mx-auto">
      {/* Header */}
      <header className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-emerald-400 font-pixel">DONKINUS</h1>
          <p className="text-gray-400 text-sm">Welcome, {user?.displayName}</p>
        </div>
        <button onClick={logout} className="btn-secondary text-sm">
          Logout
        </button>
      </header>

      {/* Action Buttons */}
      <div className="flex gap-3 mb-8">
        <button onClick={() => setShowCreate(true)} className="btn-primary">
          Create Game
        </button>
        <button onClick={() => setShowJoin(true)} className="btn-gold">
          Join Game
        </button>
      </div>

      {/* Games List */}
      <h2 className="text-xl font-semibold mb-4">Your Games</h2>

      {loading ? (
        <p className="text-gray-400">Loading games...</p>
      ) : games.length === 0 ? (
        <div className="card-surface text-center py-12">
          <p className="text-gray-400 mb-4">No games yet</p>
          <p className="text-gray-500 text-sm">Create a game or join one with an invite code</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {games.map((game) => (
            <div
              key={game.id}
              className="card-surface flex items-center justify-between cursor-pointer hover:border-emerald-500 transition-colors"
              onClick={() => navigate(`/game/${game.id}`)}
            >
              <div>
                <h3 className="font-semibold text-lg">{game.name}</h3>
                <p className="text-gray-400 text-sm">
                  Blinds: {game.smallBlind}/{game.bigBlind} | Players: {game._count?.players || 0}/{game.maxPlayers}
                </p>
                <p className="text-gray-500 text-xs mt-1">
                  Host: {game.admin.displayName} |{' '}
                  <span className={
                    game.status === 'ACTIVE' ? 'text-emerald-400' :
                    game.status === 'WAITING' ? 'text-yellow-400' : 'text-gray-500'
                  }>
                    {game.status}
                  </span>
                </p>
              </div>
              <div className="text-emerald-400 text-2xl">&rarr;</div>
            </div>
          ))}
        </div>
      )}

      {/* Modals */}
      {showCreate && (
        <CreateGameModal
          onClose={() => setShowCreate(false)}
          onCreate={handleCreateGame}
        />
      )}
      {showJoin && (
        <JoinGameModal
          onClose={() => setShowJoin(false)}
          onJoin={handleJoinGame}
        />
      )}
    </div>
  );
}
