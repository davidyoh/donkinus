import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

router.use(authMiddleware);

router.get('/profile', async (req: Request, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    select: {
      id: true,
      email: true,
      displayName: true,
      avatarUrl: true,
      createdAt: true,
      lastLogin: true,
    },
  });

  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  res.json({ user });
});

router.get('/games', async (req: Request, res: Response) => {
  const games = await prisma.game.findMany({
    where: {
      OR: [
        { adminId: req.user!.userId },
        { players: { some: { userId: req.user!.userId } } },
      ],
    },
    include: {
      admin: { select: { id: true, displayName: true } },
      _count: { select: { players: true } },
    },
    orderBy: { updatedAt: 'desc' },
  });

  res.json({ games });
});

export default router;
