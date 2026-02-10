import type { ShowdownResult } from '../../types';
import CardDisplay from './CardDisplay';

interface Props {
  results: ShowdownResult[];
  onClose: () => void;
}

export default function ShowdownOverlay({ results, onClose }: Props) {
  const winners = results.filter(r => r.isWinner);
  const losers = results.filter(r => !r.isWinner);

  return (
    <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-40">
      <div className="card-surface max-w-lg w-full mx-4">
        <h2 className="text-2xl font-bold text-center mb-4 text-gold">Showdown</h2>

        {/* Winners */}
        <div className="space-y-3 mb-4">
          {winners.map((result) => (
            <div
              key={result.playerId}
              className="bg-emerald-900/50 border border-emerald-500 rounded-lg p-3 flex items-center justify-between"
            >
              <div>
                <span className="font-bold text-emerald-400">WINNER</span>
                <p className="text-sm text-gray-300">{result.handDescription}</p>
                <div className="flex gap-1 mt-1">
                  {result.holeCards.map((card, i) => (
                    <CardDisplay key={i} card={card} size="sm" />
                  ))}
                </div>
              </div>
              <span className="text-xl font-bold text-emerald-400">
                +{result.amountWon}
              </span>
            </div>
          ))}
        </div>

        {/* Losers */}
        {losers.length > 0 && (
          <div className="space-y-2 mb-4">
            {losers.map((result) => (
              <div
                key={result.playerId}
                className="bg-gray-700/50 rounded-lg p-2 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm text-gray-400">{result.handDescription}</p>
                  <div className="flex gap-1 mt-1">
                    {result.holeCards.map((card, i) => (
                      <CardDisplay key={i} card={card} size="sm" />
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <button onClick={onClose} className="w-full btn-primary">
          Continue
        </button>
      </div>
    </div>
  );
}
