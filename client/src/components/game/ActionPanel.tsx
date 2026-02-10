import { useState, useMemo } from 'react';

interface Props {
  isMyTurn: boolean;
  validActions: string[];
  currentBet: number;
  myCurrentBet: number;
  myChipStack: number;
  minRaise: number;
  bigBlind: number;
  pot: number;
  onAction: (action: { type: string; amount?: number }) => void;
}

export default function ActionPanel({
  isMyTurn,
  validActions,
  currentBet,
  myCurrentBet,
  myChipStack,
  minRaise,
  bigBlind,
  pot,
  onAction,
}: Props) {
  const toCall = currentBet - myCurrentBet;
  const minRaiseTotal = currentBet + minRaise;
  const maxRaise = myChipStack + myCurrentBet;

  const [raiseAmount, setRaiseAmount] = useState(minRaiseTotal);

  // Preset raise amounts
  const presets = useMemo(() => {
    const amounts: { label: string; value: number }[] = [];
    const halfPot = Math.floor(pot / 2) + currentBet;
    const fullPot = pot + currentBet;
    const doublePot = pot * 2 + currentBet;

    if (halfPot >= minRaiseTotal && halfPot <= maxRaise) {
      amounts.push({ label: '1/2 Pot', value: halfPot });
    }
    if (fullPot >= minRaiseTotal && fullPot <= maxRaise) {
      amounts.push({ label: 'Pot', value: fullPot });
    }
    if (doublePot >= minRaiseTotal && doublePot <= maxRaise) {
      amounts.push({ label: '2x Pot', value: doublePot });
    }
    return amounts;
  }, [pot, currentBet, minRaiseTotal, maxRaise]);

  if (!isMyTurn) {
    return (
      <div className="text-center text-gray-400 py-2">
        Waiting for other players...
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Raise slider */}
      {validActions.includes('raise') && (
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-400 w-20">Raise to:</span>
          <input
            type="range"
            min={minRaiseTotal}
            max={maxRaise}
            step={bigBlind}
            value={raiseAmount}
            onChange={(e) => setRaiseAmount(Number(e.target.value))}
            className="flex-1 accent-emerald-500"
          />
          <input
            type="number"
            value={raiseAmount}
            onChange={(e) => setRaiseAmount(Math.max(minRaiseTotal, Math.min(maxRaise, Number(e.target.value))))}
            className="w-24 input-field text-center text-sm py-1"
            min={minRaiseTotal}
            max={maxRaise}
          />
        </div>
      )}

      {/* Preset buttons */}
      {validActions.includes('raise') && presets.length > 0 && (
        <div className="flex gap-2 justify-center">
          {presets.map((p) => (
            <button
              key={p.label}
              onClick={() => setRaiseAmount(p.value)}
              className="btn-secondary text-xs px-3 py-1"
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-3 justify-center flex-wrap">
        {validActions.includes('fold') && (
          <button
            onClick={() => onAction({ type: 'fold' })}
            className="btn-danger px-6 py-3 text-lg"
          >
            Fold
          </button>
        )}

        {validActions.includes('check') && (
          <button
            onClick={() => onAction({ type: 'check' })}
            className="btn-secondary px-6 py-3 text-lg"
          >
            Check
          </button>
        )}

        {validActions.includes('call') && (
          <button
            onClick={() => onAction({ type: 'call' })}
            className="btn-primary px-6 py-3 text-lg"
          >
            Call {toCall}
          </button>
        )}

        {validActions.includes('raise') && (
          <button
            onClick={() => onAction({ type: 'raise', amount: raiseAmount })}
            className="btn-gold px-6 py-3 text-lg"
          >
            Raise to {raiseAmount}
          </button>
        )}

        {validActions.includes('all-in') && (
          <button
            onClick={() => onAction({ type: 'all-in' })}
            className="btn bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 text-lg"
          >
            All-In ({myChipStack})
          </button>
        )}
      </div>
    </div>
  );
}
