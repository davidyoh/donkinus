import { Server, Socket } from 'socket.io';
import { verifyToken } from '../auth/jwt.js';
import { gameManager } from './gameManager.js';
import { PlayerAction, Card } from '../types/game.js';
import { GameEvent } from '../game/engine.js';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  gameId?: string;
}

export function setupSocketHandlers(io: Server): void {
  // Authentication middleware
  io.use((socket: AuthenticatedSocket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication required'));
    }

    const payload = verifyToken(token);
    if (!payload) {
      return next(new Error('Invalid token'));
    }

    socket.userId = payload.userId;
    next();
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    console.log(`Player connected: ${socket.userId}`);

    // ─── Join Game ──────────────────────────────────────

    socket.on('joinGame', async (data: { gameId: string }) => {
      const { gameId } = data;
      if (!gameId || !socket.userId) return;

      const engine = await gameManager.getOrCreateEngine(gameId);
      if (!engine) {
        socket.emit('error', { message: 'Game not found or completed' });
        return;
      }

      socket.gameId = gameId;
      socket.join(gameId);

      // Ensure this player is in the engine (handles late joiners)
      await gameManager.syncPlayer(gameId, socket.userId);
      engine.setPlayerConnected(socket.userId, true);

      // Send current state to the joining player
      const publicState = engine.getPublicState(socket.userId);
      socket.emit('gameState', {
        config: engine.getConfig(),
        players: engine.getPlayers().map(p => ({
          userId: p.userId,
          displayName: p.displayName,
          seatIndex: p.seatIndex,
          chipStack: p.chipStack,
          isConnected: p.isConnected,
        })),
        hand: publicState,
      });

      // Notify others with updated player list
      const allPlayers = engine.getPlayers().map(p => ({
        userId: p.userId,
        displayName: p.displayName,
        avatarUrl: p.avatarUrl,
        seatIndex: p.seatIndex,
        chipStack: p.chipStack,
        isConnected: p.isConnected,
      }));
      socket.to(gameId).emit('playerJoined', {
        userId: socket.userId,
        players: allPlayers,
      });

      // Set up game engine events for this room
      setupEngineEvents(io, gameId, engine);
    });

    // ─── Player Action ──────────────────────────────────

    socket.on('playerAction', (data: { action: PlayerAction }) => {
      if (!socket.gameId || !socket.userId) return;

      const engine = gameManager.getEngine(socket.gameId);
      if (!engine) {
        socket.emit('error', { message: 'No active game' });
        return;
      }

      const result = engine.processAction(socket.userId, data.action);

      if (!result.success) {
        socket.emit('actionError', { message: result.error });
      }
    });

    // ─── Start Hand ─────────────────────────────────────

    socket.on('startHand', () => {
      if (!socket.gameId || !socket.userId) return;

      const engine = gameManager.getEngine(socket.gameId);
      if (!engine) return;

      if (!engine.canStartHand()) {
        socket.emit('error', { message: 'Cannot start hand (need 2+ players)' });
        return;
      }

      engine.startNewHand();
    });

    // ─── Request State Sync ─────────────────────────────

    socket.on('requestGameState', () => {
      if (!socket.gameId || !socket.userId) return;

      const engine = gameManager.getEngine(socket.gameId);
      if (!engine) return;

      const publicState = engine.getPublicState(socket.userId);
      socket.emit('gameState', {
        config: engine.getConfig(),
        players: engine.getPlayers().map(p => ({
          userId: p.userId,
          displayName: p.displayName,
          seatIndex: p.seatIndex,
          chipStack: p.chipStack,
          isConnected: p.isConnected,
        })),
        hand: publicState,
      });
    });

    // ─── Chat Message ─────────────────────────────────────

    socket.on('chatMessage', (data: { message: string }) => {
      if (!socket.gameId || !socket.userId) return;
      const message = (data.message || '').trim();
      if (!message || message.length > 500) return;

      const engine = gameManager.getEngine(socket.gameId);
      const player = engine?.getPlayers().find(p => p.userId === socket.userId);
      const displayName = player?.displayName || 'Unknown';

      io.to(socket.gameId).emit('chatMessage', {
        userId: socket.userId,
        displayName,
        message,
        timestamp: Date.now(),
      });
    });

    // ─── Leave Game ─────────────────────────────────────

    socket.on('leaveGame', () => {
      handleLeave(socket, io);
    });

    // ─── Disconnect ─────────────────────────────────────

    socket.on('disconnect', () => {
      console.log(`Player disconnected: ${socket.userId}`);
      if (socket.gameId && socket.userId) {
        const engine = gameManager.getEngine(socket.gameId);
        if (engine) {
          engine.setPlayerConnected(socket.userId, false);
          io.to(socket.gameId).emit('playerDisconnected', {
            userId: socket.userId,
          });
        }
      }
    });
  });
}

function handleLeave(socket: AuthenticatedSocket, io: Server): void {
  if (!socket.gameId || !socket.userId) return;

  const engine = gameManager.getEngine(socket.gameId);
  if (engine) {
    engine.setPlayerConnected(socket.userId, false);
    io.to(socket.gameId).emit('playerLeft', { userId: socket.userId });
  }

  socket.leave(socket.gameId);
  socket.gameId = undefined;
}

const setupEngines = new Set<string>();

function setupEngineEvents(io: Server, gameId: string, engine: ReturnType<typeof gameManager.getEngine>): void {
  if (!engine || setupEngines.has(gameId)) return;
  setupEngines.add(gameId);

  engine.onEvent((event: GameEvent) => {
    switch (event.type) {
      case 'hand_started':
        io.to(gameId).emit('handStarted', { handNumber: event.handNumber });
        break;

      case 'cards_dealt':
        // Send private cards to each player individually
        for (const [playerId, cards] of event.playerCards) {
          const sockets = io.sockets.adapter.rooms.get(gameId);
          if (sockets) {
            for (const socketId of sockets) {
              const sock = io.sockets.sockets.get(socketId) as AuthenticatedSocket | undefined;
              if (sock?.userId === playerId) {
                sock.emit('holeCards', { cards });
              }
            }
          }
        }
        // Send public state update (with hidden cards) to everyone
        broadcastPublicState(io, gameId, engine);
        break;

      case 'community_cards':
        io.to(gameId).emit('communityCards', {
          cards: event.cards,
          phase: event.phase,
        });
        break;

      case 'player_action':
        io.to(gameId).emit('playerAction', {
          playerId: event.playerId,
          action: event.action,
        });
        broadcastPublicState(io, gameId, engine);
        break;

      case 'phase_changed':
        io.to(gameId).emit('phaseChanged', { phase: event.phase });
        break;

      case 'turn_started':
        io.to(gameId).emit('turnStarted', {
          playerId: event.playerId,
          validActions: event.validActions,
        });
        broadcastPublicState(io, gameId, engine);
        break;

      case 'pot_updated':
        io.to(gameId).emit('potUpdated', { pot: event.pot });
        break;

      case 'showdown':
        io.to(gameId).emit('showdown', { results: event.results });
        break;

      case 'hand_complete': {
        io.to(gameId).emit('handComplete', { results: event.results });

        // Save hand history
        const histData = engine.getHandHistoryData();
        if (histData) {
          const winner = event.results.find(r => r.isWinner);
          gameManager.saveHandHistory(
            gameId,
            histData.handNumber,
            histData.communityCards,
            histData.playerStates,
            histData.actions,
            winner?.playerId || null,
            winner?.handDescription || null,
            event.results.reduce((sum, r) => sum + r.amountWon, 0)
          ).catch(err => console.error('Failed to save hand history:', err));

          // Update player chips in database
          for (const player of engine.getPlayers()) {
            gameManager.updatePlayerChips(gameId, player.userId, player.chipStack)
              .catch(err => console.error('Failed to update player chips:', err));
          }
        }
        break;
      }

      case 'player_timeout':
        io.to(gameId).emit('playerTimeout', { playerId: event.playerId });
        break;
    }
  });
}

function broadcastPublicState(
  io: Server,
  gameId: string,
  engine: ReturnType<typeof gameManager.getEngine>
): void {
  if (!engine) return;

  const sockets = io.sockets.adapter.rooms.get(gameId);
  if (!sockets) return;

  for (const socketId of sockets) {
    const sock = io.sockets.sockets.get(socketId) as AuthenticatedSocket | undefined;
    if (sock?.userId) {
      const state = engine.getPublicState(sock.userId);
      sock.emit('gameStateUpdate', { hand: state });
    }
  }
}
