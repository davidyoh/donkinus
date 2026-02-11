import { useMemo } from 'react';
import type { PublicHandState, Card, PlayerInfo } from '../../types';
import CardDisplay from './CardDisplay';
import PlayerSeat from './PlayerSeat';

interface Props {
  hand: PublicHandState | null;
  holeCards: [Card, Card] | null;
  players: PlayerInfo[];
  currentUserId: string;
}

/**
 * Positions for 9 seats around an oval table.
 * Coordinates as percentages of the container.
 */
const SEAT_POSITIONS = [
  { top: '78%', left: '50%' },  // 0 - bottom center (current player)
  { top: '72%', left: '18%' },  // 1 - bottom left
  { top: '45%', left: '5%' },   // 2 - middle left
  { top: '15%', left: '18%' },  // 3 - top left
  { top: '5%', left: '38%' },   // 4 - top center-left
  { top: '5%', left: '62%' },   // 5 - top center-right
  { top: '15%', left: '82%' },  // 6 - top right
  { top: '45%', left: '95%' },  // 7 - middle right
  { top: '72%', left: '82%' },  // 8 - bottom right
];

export default function PokerTable({ hand, holeCards, players, currentUserId }: Props) {
  // Map seat indices to display positions, centering current user at bottom
  const seatMap = useMemo(() => {
    const map = new Map<number, typeof SEAT_POSITIONS[0]>();
    const currentPlayer = hand?.players.find(p => p.userId === currentUserId)
      || players.find(p => p.userId === currentUserId);

    const currentSeat = currentPlayer?.seatIndex ?? 0;

    // Arrange so current player is at position 0 (bottom center)
    const allSeats = hand?.players || players.map(p => ({
      ...p,
      currentBet: 0,
      status: 'active' as const,
      hasActed: false,
      lastAction: undefined,
      holeCards: null,
      cardCount: 0,
    }));

    allSeats.forEach((player) => {
      const displayIndex = ((player.seatIndex - currentSeat + 9) % 9);
      map.set(player.seatIndex, SEAT_POSITIONS[displayIndex]);
    });

    return map;
  }, [hand, players, currentUserId]);

  const activePlayers = hand?.players || [];
  const displayPlayers = hand ? activePlayers : players.map(p => ({
    userId: p.userId,
    displayName: p.displayName,
    seatIndex: p.seatIndex,
    chipStack: p.chipStack,
    currentBet: 0,
    status: 'active' as const,
    hasActed: false,
    isConnected: p.isConnected,
    lastAction: undefined,
    holeCards: null as [Card, Card] | null,
    cardCount: 0,
  }));

  return (
    <div className="relative w-full h-full min-h-[500px]">
      {/* Table Background */}
      <div className="absolute inset-8 md:inset-16 rounded-[50%] bg-felt border-8 border-wood shadow-2xl overflow-hidden">
        {/* Table felt texture overlay */}
        <div className="absolute inset-0 opacity-10 bg-gradient-to-b from-white to-transparent" />

        {/* Inner rail */}
        <div className="absolute inset-4 rounded-[50%] border-2 border-felt-light/30" />

        {/* Community Cards */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-2">
          {/* Pot display */}
          {hand && hand.pot > 0 && (
            <div className="bg-black/40 rounded-full px-4 py-1 text-gold font-bold text-sm mb-1">
              Pot: {hand.pot}
            </div>
          )}

          {/* Community cards */}
          <div className="flex gap-1.5">
            {hand?.communityCards.map((card, i) => (
              <CardDisplay key={i} card={card} size="md" />
            ))}
            {/* Empty slots for unrevealed cards */}
            {hand && Array.from({ length: 5 - (hand.communityCards.length || 0) }).map((_, i) => (
              <div
                key={`empty-${i}`}
                className="w-12 h-16 rounded-md border border-felt-light/20"
              />
            ))}
          </div>

          {/* Phase indicator */}
          {hand && (
            <div className="text-felt-light/60 text-xs uppercase tracking-wider mt-1">
              {hand.phase}
            </div>
          )}
        </div>
      </div>

      {/* Player Seats */}
      {displayPlayers.map((player) => {
        const pos = seatMap.get(player.seatIndex);
        if (!pos) return null;

        const isCurrentUser = player.userId === currentUserId;
        const isActivePlayer = hand?.players[hand.activePlayerIndex]?.userId === player.userId;
        const playerHoleCards = isCurrentUser ? holeCards : player.holeCards;

        return (
          <PlayerSeat
            key={player.userId}
            player={player}
            playerInfo={players.find(p => p.userId === player.userId)}
            position={pos}
            isCurrentUser={isCurrentUser}
            isActivePlayer={isActivePlayer}
            holeCards={playerHoleCards}
            isDealer={hand ? hand.players[hand.dealerIndex]?.userId === player.userId : false}
          />
        );
      })}
    </div>
  );
}
