# Donkinus - Texas Hold'em Poker Platform

**v0.1.0** | [Changelog](CHANGELOG.md) | [TODO](TODO.md)

> **Note:** This project is in very active development. Features may be incomplete, APIs may change, and your mileage may vary. Contributions and feedback are welcome, but expect rough edges.

A real-time multiplayer Texas Hold'em poker platform with server-side game validation, Socket.io for real-time play, and a React frontend with a CSS-based poker table.

An experiment in vibe coding, with Claude Code.

Inspired by DonkHouse and Balatro. Intended for friendly home and non-cash games only. The name Donkinus is extremely loosely based off the latin word for donkey prepended with the word "donk".

## Roadmap
- In person mode

## Tech Stack

- **Backend**: Node.js, Express, TypeScript, Socket.io, Prisma (PostgreSQL)
- **Frontend**: React, Vite, Tailwind CSS, Socket.io Client
- **Auth**: Passport.js (Google OAuth), JWT, dev/guest login
- **Hand Evaluation**: pokersolver
- **Testing**: Vitest

## Project Structure

```
donkinus/
├── server/                 # Backend
│   ├── src/
│   │   ├── auth/           # Passport & JWT auth
│   │   ├── config/         # Environment config
│   │   ├── game/           # Core game engine
│   │   │   ├── deck.ts     # Card deck management
│   │   │   ├── betting.ts  # Betting logic & validation
│   │   │   ├── evaluator.ts# Hand evaluation (pokersolver)
│   │   │   └── engine.ts   # Game flow controller
│   │   ├── middleware/      # Auth & validation middleware
│   │   ├── routes/          # REST API routes
│   │   ├── socket/          # Socket.io handlers
│   │   └── types/           # TypeScript types
│   └── prisma/              # Database schema
├── client/                  # Frontend
│   ├── src/
│   │   ├── components/      # React components
│   │   │   ├── auth/        # Login components
│   │   │   ├── lobby/       # Game lobby UI
│   │   │   └── game/        # Poker table & actions
│   │   ├── context/         # Auth & Game contexts
│   │   ├── pages/           # Route pages
│   │   ├── services/        # API & Socket clients
│   │   └── types/           # Shared types
│   └── public/
└── package.json             # Workspace root
```

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL database

### Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment:
   ```bash
   cp server/.env.example server/.env
   # Edit server/.env with your database URL and OAuth credentials
   ```

3. Set up the database:
   ```bash
   cd server && npx prisma db push
   ```

4. Run development servers:
   ```bash
   npm run dev
   ```

   This starts:
   - Backend on `http://localhost:3001`
   - Frontend on `http://localhost:5173`

### Running Tests

```bash
cd server && npx vitest run
```

## Game Features

- Server-side validation for all game actions
- Real-time game state sync via Socket.io
- Proper Texas Hold'em rules (blinds, betting rounds, side pots)
- Hand evaluation using pokersolver
- Player timeout with auto-fold/check
- Invite code system for private games
- Mobile-responsive table layout

## Card Shuffling — Fisher-Yates Algorithm

The deck is shuffled using the [Fisher-Yates (Knuth) algorithm](https://en.wikipedia.org/wiki/Fisher%E2%80%93Yates_shuffle), which produces a uniformly distributed permutation of the 52-card deck. The algorithm iterates backward through the array, swapping each element with a randomly chosen element at or before its current position.

The current implementation uses `Math.random()` as its entropy source. In V8 (Node.js), this is backed by the **xorshift128+** PRNG — fast and statistically sound, but not cryptographically secure. This is a deliberate trade-off: for a social, non-cash poker game, `Math.random()` is more than sufficient. For a real-money platform, the shuffle should be upgraded to use `crypto.getRandomValues()`, which draws from the operating system's entropy pool.

See `server/src/game/deck.ts` for the implementation.

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/dev/login` | Dev/guest login |
| GET | `/auth/google` | Google OAuth |
| GET | `/auth/me` | Get current user |
| POST | `/game/create` | Create new game |
| GET | `/game/my-games` | List user's games |
| GET | `/game/:id` | Get game details |
| POST | `/game/join` | Join game by invite code |
| DELETE | `/game/:id` | Close game (admin) |

## Socket.io Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `joinGame` | Client → Server | Join a game room |
| `playerAction` | Client → Server | Send fold/check/call/raise/all-in |
| `startHand` | Client → Server | Request new hand deal |
| `gameState` | Server → Client | Full game state sync |
| `gameStateUpdate` | Server → Client | Hand state update |
| `holeCards` | Server → Client | Private cards (per-player) |
| `communityCards` | Server → Client | Flop/turn/river cards |
| `showdown` | Server → Client | Hand results |
