import type { JwtPayload } from '../auth/jwt.js';

declare global {
  namespace Express {
    interface User {
      userId: string;
      email: string;
    }
  }
}
