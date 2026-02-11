import { useState, useRef, useEffect } from 'react';
import type { ChatMessage } from '../../services/socket';

interface Props {
  messages: ChatMessage[];
  currentUserId: string;
  onSend: (message: string) => void;
}

export default function ChatSidebar({ messages, currentUserId, onSend }: Props) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setInput('');
  };

  const formatTime = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="flex flex-col h-full bg-gray-800 border-r border-gray-700">
      <div className="px-3 py-2 border-b border-gray-700 text-sm font-semibold text-gray-300">
        Chat
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5 min-h-0">
        {messages.length === 0 && (
          <p className="text-gray-500 text-xs text-center mt-4">No messages yet</p>
        )}
        {messages.map((msg, i) => {
          const isMe = msg.userId === currentUserId;
          return (
            <div key={i} className="text-sm break-words">
              <span className="text-gray-500 text-xs mr-1">{formatTime(msg.timestamp)}</span>
              <span className={isMe ? 'text-gold font-medium' : 'text-blue-400 font-medium'}>
                {msg.displayName}:
              </span>{' '}
              <span className="text-gray-200">{msg.message}</span>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-2 border-t border-gray-700 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message..."
          maxLength={500}
          className="flex-1 bg-gray-700 text-white text-sm rounded px-2 py-1.5 outline-none focus:ring-1 focus:ring-gold/50"
        />
        <button
          type="submit"
          disabled={!input.trim()}
          className="bg-gold/80 hover:bg-gold text-black text-sm font-medium px-3 py-1.5 rounded disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Send
        </button>
      </form>
    </div>
  );
}
