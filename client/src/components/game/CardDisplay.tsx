import type { Card } from '../../types';

const SUIT_SYMBOLS: Record<string, { symbol: string; color: string }> = {
  s: { symbol: '\u2660', color: '#1a1a1a' },
  h: { symbol: '\u2665', color: '#cc3333' },
  d: { symbol: '\u2666', color: '#3366cc' },
  c: { symbol: '\u2663', color: '#339933' },
};

const RANK_DISPLAY: Record<string, string> = {
  T: '10', J: 'J', Q: 'Q', K: 'K', A: 'A',
  '2': '2', '3': '3', '4': '4', '5': '5',
  '6': '6', '7': '7', '8': '8', '9': '9',
};

interface Props {
  card?: Card | null;
  faceDown?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export default function CardDisplay({ card, faceDown = false, size = 'md' }: Props) {
  const sizeClasses = {
    sm: 'w-8 h-11 text-xs',
    md: 'w-12 h-16 text-sm',
    lg: 'w-16 h-22 text-base',
  };

  if (faceDown || !card) {
    return (
      <div
        className={`${sizeClasses[size]} rounded-md border-2 border-gray-500 bg-gradient-to-br from-blue-900 to-blue-800 flex items-center justify-center shadow-lg`}
      >
        <div className="w-3/4 h-3/4 border border-blue-600 rounded-sm bg-blue-800/50" />
      </div>
    );
  }

  const rank = card[0];
  const suit = card[1];
  const { symbol, color } = SUIT_SYMBOLS[suit] || { symbol: '?', color: '#fff' };
  const displayRank = RANK_DISPLAY[rank] || rank;

  return (
    <div
      className={`${sizeClasses[size]} rounded-md border-2 border-gray-300 bg-white flex flex-col items-center justify-center shadow-lg font-bold`}
      style={{ color }}
    >
      <span className="leading-none">{displayRank}</span>
      <span className="leading-none text-lg">{symbol}</span>
    </div>
  );
}
