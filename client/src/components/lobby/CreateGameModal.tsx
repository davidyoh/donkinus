import { useState } from 'react';

interface Props {
  onClose: () => void;
  onCreate: (params: {
    name: string;
    smallBlind: number;
    bigBlind: number;
    minBuyIn: number;
    maxBuyIn: number;
    maxPlayers: number;
    turnTimeoutMs: number;
  }) => Promise<void>;
}

export default function CreateGameModal({ onClose, onCreate }: Props) {
  const [name, setName] = useState('');
  const [smallBlind, setSmallBlind] = useState(10);
  const [bigBlind, setBigBlind] = useState(20);
  const [minBuyIn, setMinBuyIn] = useState(1000);
  const [maxBuyIn, setMaxBuyIn] = useState(5000);
  const [maxPlayers, setMaxPlayers] = useState(9);
  const [turnTimeoutSec, setTurnTimeoutSec] = useState(30);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await onCreate({
        name,
        smallBlind,
        bigBlind,
        minBuyIn,
        maxBuyIn,
        maxPlayers,
        turnTimeoutMs: turnTimeoutSec * 1000,
      });
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create game');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
      <div className="card-surface max-w-md w-full max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold mb-4">Create New Game</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-300 mb-1">Game Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Friday Night Poker"
              className="input-field"
              required
              maxLength={50}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-300 mb-1">Small Blind</label>
              <input
                type="number"
                value={smallBlind}
                onChange={(e) => setSmallBlind(Number(e.target.value))}
                className="input-field"
                min={1}
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-1">Big Blind</label>
              <input
                type="number"
                value={bigBlind}
                onChange={(e) => setBigBlind(Number(e.target.value))}
                className="input-field"
                min={2}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-300 mb-1">Min Buy-In</label>
              <input
                type="number"
                value={minBuyIn}
                onChange={(e) => setMinBuyIn(Number(e.target.value))}
                className="input-field"
                min={100}
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-1">Max Buy-In</label>
              <input
                type="number"
                value={maxBuyIn}
                onChange={(e) => setMaxBuyIn(Number(e.target.value))}
                className="input-field"
                min={100}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-300 mb-1">Max Players (2-9)</label>
              <select
                value={maxPlayers}
                onChange={(e) => setMaxPlayers(Number(e.target.value))}
                className="input-field"
              >
                {[2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                  <option key={n} value={n}>{n} players</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-1">Turn Timer</label>
              <select
                value={turnTimeoutSec}
                onChange={(e) => setTurnTimeoutSec(Number(e.target.value))}
                className="input-field"
              >
                <option value={15}>15 seconds</option>
                <option value={30}>30 seconds</option>
                <option value={45}>45 seconds</option>
                <option value={60}>60 seconds</option>
                <option value={90}>90 seconds</option>
                <option value={120}>2 minutes</option>
              </select>
            </div>
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <div className="flex gap-3 justify-end">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Creating...' : 'Create Game'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
