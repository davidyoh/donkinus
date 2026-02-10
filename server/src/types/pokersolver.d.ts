declare module 'pokersolver' {
  interface Hand {
    rank: number;
    descr: string;
    name: string;
    cards: any[];
  }

  interface HandConstructor {
    solve(cards: string[]): Hand;
    winners(hands: Hand[]): Hand[];
  }

  export const Hand: HandConstructor;
}
