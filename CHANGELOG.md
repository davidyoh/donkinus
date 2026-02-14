# Changelog

All notable changes to this project will be documented in this file.

Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
This project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

*Nothing yet.*

---

## [0.1.0] - 2026-02-14

First versioned release. Consolidates all work from initial commit through documentation and project tracking improvements.

### Added

- **Core poker engine** — Full Texas Hold'em game flow: preflop, flop, turn, river, showdown (PR #1)
- **Real-time multiplayer** — Socket.io rooms for game isolation with live state sync
- **Hand evaluation** — pokersolver integration with side pot distribution
- **Fisher-Yates deck shuffle** — Uniformly distributed card permutations using Math.random (xorshift128+)
- **Betting system** — Fold, check, call, raise, all-in with server-side validation
- **Turn timer** — Configurable timeout with auto-fold/check (default 30s)
- **Authentication** — Google OAuth 2.0 via Passport.js, JWT tokens, guest/dev login
- **Game lobby** — Create games, list active games, join by invite code
- **Invite link system** — UUID invite codes with copy-to-clipboard join links (PR #9)
- **Player profiles** — Display names and avatars
- **Real-time chat** — In-game chat sidebar via Socket.io (PR #11)
- **Game settings** — Configurable blinds, buy-in ranges, max players (PR #11)
- **9-seat poker table** — CSS-based oval table layout with relative player positioning
- **Card display** — Suit/rank rendering with color coding
- **Showdown overlay** — Modal with hand results and winner display
- **Action panel** — Betting controls with raise slider
- **Docker deployment** — Multi-stage Docker builds, docker-compose with PostgreSQL (PR #2)
- **Database** — PostgreSQL via Prisma ORM with User, Game, GamePlayer, HandHistory models
- **Security middleware** — Helmet, CORS, rate limiting (100 req/15min), Zod validation
- **Test suite** — Vitest tests for deck, betting, and engine modules (47 tests)
- **Documentation** — README with setup guide, API reference, Socket.io events, Fisher-Yates explanation
- **TODO.md** — Project task tracker with planned features and security items

### Fixed

- Player count and engine sync issues (PR #10)
- Guest login flow (PR #10)
- TypeScript build errors (PR #4)
- Docker database init and nginx proxy trust (PR #5)
- Nginx routing conflict and Google OAuth callback URL derivation (PR #8)

---

[Unreleased]: https://github.com/davidyoh/donkinus/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/davidyoh/donkinus/releases/tag/v0.1.0
