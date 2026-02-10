import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { joinGame } from '../services/api';

export default function JoinPage() {
  const { inviteCode } = useParams<{ inviteCode: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [buyIn, setBuyIn] = useState(1000);
  const [seatIndex, setSeatIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl text-gray-400">Loading...</div>
      </div>
    );
  }

  if (!user) {
    localStorage.setItem('pendingInvite', inviteCode || '');
    window.location.href = '/login';
    return null;
  }

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode) return;
    setLoading(true);
    setError('');

    try {
      const { gameId } = await joinGame(inviteCode, buyIn, seatIndex);
      navigate(`/game/${gameId}`, { replace: true });
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to join game');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-4">
      <div className="card-surface max-w-md w-full">
        <h1 className="text-2xl font-bold text-emerald-400 font-pixel mb-2">DONKINUS</h1>
        <h2 className="text-lg font-semibold mb-4">Join Game</h2>
        <p className="text-gray-400 text-sm mb-6">
          Invite code: <span className="text-gray-300 font-mono">{inviteCode?.slice(0, 8)}...</span>
        </p>

        <form onSubmit={handleJoin} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-300 mb-1">Buy-In Amount</label>
            <input
              type="number"
              value={buyIn}
              onChange={(e) => setBuyIn(Number(e.target.value))}
              className="input-field"
              min={100}
              required
            />
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-1">Preferred Seat</label>
            <select
              value={seatIndex}
              onChange={(e) => setSeatIndex(Number(e.target.value))}
              className="input-field"
            >
              {Array.from({ length: 9 }, (_, i) => (
                <option key={i} value={i}>Seat {i + 1}</option>
              ))}
            </select>
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="btn-secondary flex-1"
            >
              Back to Lobby
            </button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? 'Joining...' : 'Join Game'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
