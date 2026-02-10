import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';

const router = Router();
const prisma = new PrismaClient();

// All game routes require authentication
router.use(authMiddleware);

// ─── Create Game ──────────────────────────────────────────

const createGameSchema = z.object({
  name: z.string().min(1).max(50),
  smallBlind: z.number().int().min(1).max(10000).default(10),
  bigBlind: z.number().int().min(2).max(20000).default(20),
  minBuyIn: z.number().int().min(100).max(100000).default(1000),
  maxBuyIn: z.number().int().min(100).max(1000000).default(5000),
  maxPlayers: z.number().int().min(2).max(9).default(9),
  turnTimeoutMs: z.number().int().min(10000).max(120000).default(30000),
});

router.post('/create', validate(createGameSchema), async (req: Request, res: Response) => {
  const data = req.body;

  if (data.bigBlind <= data.smallBlind) {
    res.status(400).json({ error: 'Big blind must be greater than small blind' });
    return;
  }

  if (data.maxBuyIn < data.minBuyIn) {
    res.status(400).json({ error: 'Max buy-in must be >= min buy-in' });
    return;
  }

  const game = await prisma.game.create({
    data: {
      name: data.name,
      adminId: req.user!.userId,
      smallBlind: data.smallBlind,
      bigBlind: data.bigBlind,
      minBuyIn: data.minBuyIn,
      maxBuyIn: data.maxBuyIn,
      maxPlayers: data.maxPlayers,
      turnTimeoutMs: data.turnTimeoutMs,
      players: {
        create: {
          userId: req.user!.userId,
          seatIndex: 0,
          chipStack: data.minBuyIn,
        },
      },
    },
    include: {
      admin: { select: { id: true, displayName: true } },
      _count: { select: { players: true } },
    },
  });

  res.status(201).json({ game });
});

// ─── List User's Games ───────────────────────────────────

router.get('/my-games', async (req: Request, res: Response) => {
  const games = await prisma.game.findMany({
    where: {
      OR: [
        { adminId: req.user!.userId },
        { players: { some: { userId: req.user!.userId } } },
      ],
    },
    include: {
      admin: { select: { id: true, displayName: true } },
      players: {
        include: {
          user: { select: { id: true, displayName: true } },
        },
      },
      _count: { select: { players: true } },
    },
    orderBy: { updatedAt: 'desc' },
  });

  res.json({ games });
});

// ─── Get Game Details ─────────────────────────────────────

router.get('/:gameId', async (req: Request, res: Response) => {
  const game = await prisma.game.findUnique({
    where: { id: req.params.gameId as string },
    include: {
      admin: { select: { id: true, displayName: true } },
      players: {
        include: {
          user: { select: { id: true, displayName: true, avatarUrl: true } },
        },
        orderBy: { seatIndex: 'asc' },
      },
    },
  });

  if (!game) {
    res.status(404).json({ error: 'Game not found' });
    return;
  }

  res.json({ game });
});

// ─── Join Game by Invite Code ─────────────────────────────

const joinGameSchema = z.object({
  inviteCode: z.string().uuid(),
  buyIn: z.number().int().min(1),
  seatIndex: z.number().int().min(0).max(8),
});

router.post('/join', validate(joinGameSchema), async (req: Request, res: Response) => {
  const { inviteCode, buyIn, seatIndex } = req.body;

  const game = await prisma.game.findUnique({
    where: { inviteCode },
    include: { players: true },
  });

  if (!game) {
    res.status(404).json({ error: 'Game not found' });
    return;
  }

  if (game.status === 'COMPLETED') {
    res.status(400).json({ error: 'Game is already completed' });
    return;
  }

  if (game.players.length >= game.maxPlayers) {
    res.status(400).json({ error: 'Game is full' });
    return;
  }

  if (game.players.some(p => p.userId === req.user!.userId)) {
    res.json({ gameId: game.id });
    return;
  }

  if (game.players.some(p => p.seatIndex === seatIndex)) {
    res.status(400).json({ error: 'Seat is taken' });
    return;
  }

  if (buyIn < game.minBuyIn || buyIn > game.maxBuyIn) {
    res.status(400).json({
      error: `Buy-in must be between ${game.minBuyIn} and ${game.maxBuyIn}`,
    });
    return;
  }

  const player = await prisma.gamePlayer.create({
    data: {
      gameId: game.id,
      userId: req.user!.userId,
      seatIndex,
      chipStack: buyIn,
    },
    include: {
      user: { select: { id: true, displayName: true } },
    },
  });

  res.status(201).json({ player, gameId: game.id });
});

// ─── Delete / Close Game ──────────────────────────────────

router.delete('/:gameId', async (req: Request, res: Response) => {
  const game = await prisma.game.findUnique({
    where: { id: req.params.gameId as string },
  });

  if (!game) {
    res.status(404).json({ error: 'Game not found' });
    return;
  }

  if (game.adminId !== req.user!.userId) {
    res.status(403).json({ error: 'Only the admin can delete this game' });
    return;
  }

  await prisma.game.update({
    where: { id: game.id },
    data: { status: 'COMPLETED' },
  });

  res.json({ message: 'Game closed' });
});

// ─── Get Hand History ─────────────────────────────────────

router.get('/:gameId/history', async (req: Request, res: Response) => {
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const offset = parseInt(req.query.offset as string) || 0;

  const histories = await prisma.handHistory.findMany({
    where: { gameId: req.params.gameId as string },
    orderBy: { handNumber: 'desc' },
    take: limit,
    skip: offset,
  });

  res.json({ histories });
});

export default router;
