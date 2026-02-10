import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import passport from 'passport';
import { generateToken } from '../auth/jwt.js';
import { validate } from '../middleware/validation.js';
import { authMiddleware } from '../middleware/auth.js';
import { config } from '../config/index.js';

const router = Router();
const prisma = new PrismaClient();

// ─── Google OAuth ─────────────────────────────────────────

router.get('/google', passport.authenticate('google', {
  scope: ['profile', 'email'],
  session: false,
}));

router.get('/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/login' }),
  (req: Request, res: Response) => {
    const user = req.user as any;
    const token = generateToken({ userId: user.id, email: user.email });
    // Redirect to frontend with token
    res.redirect(`${config.clientUrl}/auth/callback?token=${token}`);
  }
);

// ─── Dev/Local Auth (for development without OAuth) ───────

const devLoginSchema = z.object({
  displayName: z.string().min(2).max(30),
});

router.post('/dev/login', validate(devLoginSchema), async (req: Request, res: Response) => {
  if (config.nodeEnv === 'production') {
    res.status(403).json({ error: 'Dev login not available in production' });
    return;
  }

  const { displayName } = req.body;
  const email = `${displayName.toLowerCase().replace(/\s+/g, '.')}@dev.local`;

  let user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    user = await prisma.user.create({
      data: {
        email,
        displayName,
        authProvider: 'LOCAL',
      },
    });
  } else {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });
  }

  const token = generateToken({ userId: user.id, email: user.email });
  res.json({ token, user: { id: user.id, displayName: user.displayName, email: user.email } });
});

// ─── Token Refresh / Profile ──────────────────────────────

router.get('/me', authMiddleware, async (req: Request, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    select: {
      id: true,
      email: true,
      displayName: true,
      avatarUrl: true,
      createdAt: true,
    },
  });

  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  res.json({ user });
});

router.post('/logout', authMiddleware, (_req: Request, res: Response) => {
  // With JWT, logout is client-side (discard token).
  // For additional security, implement a token blacklist with Redis.
  res.json({ message: 'Logged out' });
});

export default router;
