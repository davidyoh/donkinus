import { useState } from 'react';
import type { Card, PublicPlayerState, PlayerInfo } from '../../types';
import CardDisplay from './CardDisplay';

interface Props {
  player: PublicPlayerState;
  playerInfo?: PlayerInfo;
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
  playerInfo,
  position,
  isCurrentUser,
  isActivePlayer,
  holeCards,
  isDealer,
}: Props) {
  const [showProfile, setShowProfile] = useState(false);
  const isFolded = player.status === 'folded';
  const isAllIn = player.status === 'all-in';
  const avatarUrl = playerInfo?.avatarUrl;
  const initial = player.displayName.charAt(0).toUpperCase();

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

        {/* Player info with avatar */}
        <div
          onClick={() => setShowProfile(!showProfile)}
          className={`
            relative rounded-lg px-3 py-1.5 text-center min-w-[90px] border-2 transition-all cursor-pointer
            ${isActivePlayer
              ? 'border-yellow-400 bg-gray-800 shadow-lg shadow-yellow-400/20'
              : isCurrentUser
                ? 'border-emerald-500 bg-gray-800'
                : 'border-gray-600 bg-gray-800/90'
            }
          `}
        >
          <div className="flex items-center gap-1.5 justify-center">
            {avatarUrl ? (
              <img src={avatarUrl} alt="" className="w-5 h-5 rounded-full object-cover" />
            ) : (
              <div className="w-5 h-5 rounded-full bg-gray-600 flex items-center justify-center text-[10px] font-bold text-gray-300 shrink-0">
                {initial}
              </div>
            )}
            <div className="text-xs font-semibold truncate max-w-[70px]">
              {player.displayName}
            </div>
          </div>
          <div className="text-xs text-gold font-mono">
            {player.chipStack.toLocaleString()}
          </div>
        </div>

        {/* Profile popup */}
        {showProfile && (
          <div
            className="absolute z-50 bg-gray-900 border border-gray-600 rounded-lg p-3 shadow-xl min-w-[160px]"
            style={{ top: '100%', marginTop: '4px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 mb-2">
              {avatarUrl ? (
                <img src={avatarUrl} alt="" className="w-10 h-10 rounded-full object-cover" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center text-lg font-bold text-gray-300">
                  {initial}
                </div>
              )}
              <div>
                <div className="font-semibold text-sm">{player.displayName}</div>
                <div className="text-[10px] text-gray-400">
                  {player.isConnected ? 'Online' : 'Offline'}
                </div>
              </div>
            </div>
            <div className="border-t border-gray-700 pt-2 space-y-1 text-xs text-gray-400">
              <div className="flex justify-between">
                <span>Chips:</span>
                <span className="text-gold font-mono">{player.chipStack.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Seat:</span>
                <span>{player.seatIndex + 1}</span>
              </div>
              <div className="flex justify-between">
                <span>Status:</span>
                <span className={
                  player.status === 'active' ? 'text-emerald-400' :
                  player.status === 'all-in' ? 'text-purple-400' :
                  player.status === 'folded' ? 'text-red-400' : 'text-gray-400'
                }>{player.status}</span>
              </div>
            </div>
            <button
              onClick={() => setShowProfile(false)}
              className="mt-2 w-full text-xs text-gray-500 hover:text-gray-300"
            >
              Close
            </button>
          </div>
        )}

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
