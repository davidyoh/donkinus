import dotenv from 'dotenv';
import path from 'path';

// Load .env from server root (works in both local dev and Docker)
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  nodeEnv: process.env.NODE_ENV || 'development',

  jwt: {
    secret: process.env.JWT_SECRET || 'dev-secret-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    callbackUrl: process.env.GOOGLE_CALLBACK_URL || `${process.env.CLIENT_URL || 'http://localhost:3001'}/auth/google/callback`,
  },

  apple: {
    clientId: process.env.APPLE_CLIENT_ID || '',
    teamId: process.env.APPLE_TEAM_ID || '',
    keyId: process.env.APPLE_KEY_ID || '',
    privateKeyPath: process.env.APPLE_PRIVATE_KEY_PATH || '',
    callbackUrl: process.env.APPLE_CALLBACK_URL || `${process.env.CLIENT_URL || 'http://localhost:3001'}/auth/apple/callback`,
  },

  game: {
    defaultTurnTimeoutMs: parseInt(process.env.DEFAULT_TURN_TIMEOUT_MS || '30000', 10),
    maxPlayersPerTable: parseInt(process.env.MAX_PLAYERS_PER_TABLE || '9', 10),
  },
} as const;
