import { PrismaClient } from '@prisma/client';
import { GameEngine } from '../game/engine.js';
import { GameConfig } from '../types/game.js';

const prisma = new PrismaClient();

/**
 * Manages active game engine instances.
 * One GameEngine per active game room.
 */
class GameManager {
  private engines = new Map<string, GameEngine>();

  async getOrCreateEngine(gameId: string): Promise<GameEngine | null> {
    if (this.engines.has(gameId)) {
      return this.engines.get(gameId)!;
    }

    // Load game config from database
    const game = await prisma.game.findUnique({
      where: { id: gameId },
      include: {
        players: {
          include: { user: { select: { id: true, displayName: true, avatarUrl: true } } },
          where: { isActive: true },
        },
      },
    });

    if (!game || game.status === 'COMPLETED') {
      return null;
    }

    const config: GameConfig = {
      gameId: game.id,
      smallBlind: game.smallBlind,
      bigBlind: game.bigBlind,
      minBuyIn: game.minBuyIn,
      maxBuyIn: game.maxBuyIn,
      maxPlayers: game.maxPlayers,
      turnTimeoutMs: game.turnTimeoutMs,
    };

    const engine = new GameEngine(config);

    // Add existing players
    for (const gp of game.players) {
      engine.addPlayer(
        gp.userId,
        gp.user.displayName,
        gp.seatIndex,
        gp.chipStack,
        gp.user.avatarUrl || undefined
      );
    }

    this.engines.set(gameId, engine);

    // Update game status to ACTIVE
    if (game.status === 'WAITING') {
      await prisma.game.update({
        where: { id: gameId },
        data: { status: 'ACTIVE' },
      });
    }

    return engine;
  }

  /**
   * Ensure a DB player is added to the cached engine (handles late joiners).
   */
  async syncPlayer(gameId: string, userId: string): Promise<void> {
    const engine = this.engines.get(gameId);
    if (!engine) return;

    // Already in the engine?
    if (engine.getPlayers().some(p => p.userId === userId)) return;

    const gp = await prisma.gamePlayer.findFirst({
      where: { gameId, userId, isActive: true },
      include: { user: { select: { id: true, displayName: true, avatarUrl: true } } },
    });

    if (gp) {
      engine.addPlayer(gp.userId, gp.user.displayName, gp.seatIndex, gp.chipStack, gp.user.avatarUrl || undefined);
    }
  }

  getEngine(gameId: string): GameEngine | undefined {
    return this.engines.get(gameId);
  }

  removeEngine(gameId: string): void {
    const engine = this.engines.get(gameId);
    if (engine) {
      engine.destroy();
      this.engines.delete(gameId);
    }
  }

  async saveHandHistory(
    gameId: string,
    handNumber: number,
    communityCards: string[],
    playerStates: any,
    actions: any,
    winnerId: string | null,
    winnerHandDesc: string | null,
    potAmount: number
  ): Promise<void> {
    await prisma.handHistory.create({
      data: {
        gameId,
        handNumber,
        communityCards,
        playerStates,
        actions,
        winnerId,
        winnerHandDesc,
        potAmount,
      },
    });
  }

  async updatePlayerChips(gameId: string, userId: string, chipStack: number): Promise<void> {
    await prisma.gamePlayer.updateMany({
      where: { gameId, userId },
      data: { chipStack },
    });
  }
}

export const gameManager = new GameManager();
