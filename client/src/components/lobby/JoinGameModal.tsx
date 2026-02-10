import { useState } from 'react';

interface Props {
  onClose: () => void;
  onJoin: (inviteCode: string, buyIn: number, seatIndex: number) => Promise<void>;
}

export default function JoinGameModal({ onClose, onJoin }: Props) {
  const [inviteCode, setInviteCode] = useState('');
  const [buyIn, setBuyIn] = useState(1000);
  const [seatIndex, setSeatIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await onJoin(inviteCode.trim(), buyIn, seatIndex);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to join game');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
      <div className="card-surface max-w-md w-full">
        <h2 className="text-xl font-bold mb-4">Join Game</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-300 mb-1">Invite Code</label>
            <input
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              placeholder="Paste invite code here"
              className="input-field"
              required
            />
          </div>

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
            <label className="block text-sm text-gray-300 mb-1">Preferred Seat (0-8)</label>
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

          <div className="flex gap-3 justify-end">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Joining...' : 'Join Game'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
