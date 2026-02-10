import type { Card, PublicPlayerState } from '../../types';
import CardDisplay from './CardDisplay';

interface Props {
  player: PublicPlayerState;
  position: { top: string; left: string };
  isCurrentUser: boolean;
  isActivePlayer: boolean;
  holeCards: [Card, Card] | null;
  isDealer: boolean;
}

const ACTION_LABELS: Record<string, string> = {
  fold: 'Fold',
  check: 'Check',
  call: 'Call',
  raise: 'Raise',
  'all-in': 'ALL IN',
};

export default function PlayerSeat({
  player,
  position,
  isCurrentUser,
  isActivePlayer,
  holeCards,
  isDealer,
}: Props) {
  const isFolded = player.status === 'folded';
  const isAllIn = player.status === 'all-in';

  return (
    <div
      className="absolute -translate-x-1/2 -translate-y-1/2"
      style={{ top: position.top, left: position.left }}
    >
      <div className={`flex flex-col items-center gap-1 ${isFolded ? 'opacity-40' : ''}`}>
        {/* Cards */}
        <div className="flex gap-0.5">
          {holeCards ? (
            <>
              <CardDisplay card={holeCards[0]} size="sm" />
              <CardDisplay card={holeCards[1]} size="sm" />
            </>
          ) : player.cardCount > 0 ? (
            <>
              <CardDisplay faceDown size="sm" />
              <CardDisplay faceDown size="sm" />
            </>
          ) : null}
        </div>

        {/* Player info */}
        <div
          className={`
            rounded-lg px-3 py-1.5 text-center min-w-[90px] border-2 transition-all
            ${isActivePlayer
              ? 'border-yellow-400 bg-gray-800 shadow-lg shadow-yellow-400/20'
              : isCurrentUser
                ? 'border-emerald-500 bg-gray-800'
                : 'border-gray-600 bg-gray-800/90'
            }
          `}
        >
          <div className="text-xs font-semibold truncate max-w-[80px]">
            {player.displayName}
          </div>
          <div className="text-xs text-gold font-mono">
            {player.chipStack.toLocaleString()}
          </div>
        </div>

        {/* Current bet */}
        {player.currentBet > 0 && (
          <div className="bg-black/60 rounded-full px-2 py-0.5 text-xs text-yellow-300">
            {player.currentBet}
          </div>
        )}

        {/* Last action badge */}
        {player.lastAction && !isFolded && (
          <div className={`
            text-[10px] px-1.5 py-0.5 rounded-full font-bold
            ${player.lastAction.type === 'raise' ? 'bg-yellow-600 text-black' :
              player.lastAction.type === 'all-in' ? 'bg-purple-600 text-white' :
              player.lastAction.type === 'call' ? 'bg-emerald-600 text-white' :
              'bg-gray-600 text-white'}
          `}>
            {ACTION_LABELS[player.lastAction.type] || player.lastAction.type}
          </div>
        )}

        {/* All-in badge */}
        {isAllIn && (
          <div className="bg-purple-600 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold animate-pulse">
            ALL IN
          </div>
        )}

        {/* Dealer button */}
        {isDealer && (
          <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-white text-black text-[10px] font-bold flex items-center justify-center border border-gray-400 shadow">
            D
          </div>
        )}

        {/* Disconnected indicator */}
        {!player.isConnected && (
          <div className="text-[10px] text-red-400">disconnected</div>
        )}
      </div>
    </div>
  );
}
