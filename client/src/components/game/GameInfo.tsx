import { useState } from 'react';
import type { GameConfig } from '../../types';

interface Props {
  config: GameConfig | null;
  playerCount: number;
  inviteCode?: string;
}

export default function GameInfo({ config, playerCount, inviteCode }: Props) {
  const [copied, setCopied] = useState(false);

  const copyInviteCode = () => {
    if (inviteCode) {
      const link = `${window.location.origin}/join/${inviteCode}`;
      navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="flex items-center gap-4 text-sm text-gray-400">
      {config && (
        <>
          <span>Blinds: {config.smallBlind}/{config.bigBlind}</span>
          <span>Players: {playerCount}/{config.maxPlayers}</span>
        </>
      )}
      {inviteCode && (
        <button
          onClick={copyInviteCode}
          className="text-emerald-400 hover:text-emerald-300 transition-colors"
          title="Copy invite code"
        >
          {copied ? 'Copied!' : 'Invite'}
        </button>
      )}
    </div>
  );
}
