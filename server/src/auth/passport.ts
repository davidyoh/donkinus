import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { PrismaClient } from '@prisma/client';
import { config } from '../config/index.js';

const prisma = new PrismaClient();

export function configurePassport(): void {
  // Google OAuth Strategy
  if (config.google.clientId) {
    passport.use(
      new GoogleStrategy(
        {
          clientID: config.google.clientId,
          clientSecret: config.google.clientSecret,
          callbackURL: config.google.callbackUrl,
        },
        async (_accessToken, _refreshToken, profile, done) => {
          try {
            const email = profile.emails?.[0]?.value;
            if (!email) {
              return done(new Error('No email found in Google profile'));
            }

            let user = await prisma.user.findFirst({
              where: {
                authProvider: 'GOOGLE',
                authProviderId: profile.id,
              },
            });

            if (!user) {
              user = await prisma.user.create({
                data: {
                  email,
                  displayName: profile.displayName || email.split('@')[0],
                  avatarUrl: profile.photos?.[0]?.value || null,
                  authProvider: 'GOOGLE',
                  authProviderId: profile.id,
                },
              });
            } else {
              user = await prisma.user.update({
                where: { id: user.id },
                data: { lastLogin: new Date() },
              });
            }

            return done(null, user as any);
          } catch (error) {
            return done(error as Error);
          }
        }
      )
    );
  }

  // Serialization
  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await prisma.user.findUnique({ where: { id } });
      done(null, user as any);
    } catch (error) {
      done(error);
    }
  });
}

export { passport };
