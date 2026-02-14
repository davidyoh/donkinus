# TODO

Collected from code comments, README roadmap, and discussions.

---

## Features

- [ ] **In-person mode** — Support for local/physical device gameplay beyond online multiplayer *(README roadmap)*
- [ ] **Sound effects** — Audio feedback for key game events (card deal, chip bets, fold, check, all-in, timer warning, win/loss)
- [ ] **Pixel art sprites** — Replace CSS-based card and table rendering with pixelized sprites/images (Balatro-inspired aesthetic)
- [ ] **Email invites** — Send game invite codes via email so players can join directly from their inbox

## Security / Hardening

- [ ] **Upgrade shuffle entropy to `crypto.getRandomValues()`** — Current Fisher-Yates shuffle uses `Math.random()` (xorshift128+ PRNG), which is sufficient for social games but not cryptographically secure. Swap to `crypto.getRandomValues()` if the platform ever handles real money. *(server/src/game/deck.ts:17-19)*
- [ ] **Security audit** — Full review of auth flows (JWT, OAuth, guest login), Socket.io event validation, rate limiting, input sanitization, and dependency vulnerabilities

## Ideas / Discussion

*Items from conversations — add new entries here as they come up.*
