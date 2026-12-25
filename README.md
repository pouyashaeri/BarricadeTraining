# Barricade Training

A Quoridor-style board game you play against an AI, with puzzles and lessons to get better at it.

## Nerd club

I run a nerd club. We build AI apps, mostly for fun, and this is one of them.

A taste of what I'm into: my PhD work is 3D modeling, shadow casting, and physics-based calculation of how hot a place feels. So my GitHub commits became **Commit City**. Every day is a lot in a little city (26 weeks across, Mon to Sun down):

- 1-2 commits: a tree
- 3-5 commits: a shade structure
- 6+ commits: a building

A real sun crosses the sky, everything casts ray-traced shadows, and the ground lights up as a heat map. A busy week literally builds shade. Yes, my commit history is now a tiny urban-heat experiment.

## Play

Open `index.html` in a browser. No install, no build.

Blue (you) starts at the bottom and races to the top row. Each turn you either move a square, jump over the other pawn, or drop a wall. Walls can't cross, overlap, or fully block a pawn in.

## The AI

The old search was slow and picked moves by gut feel, so I rewrote it. It now looks several moves ahead, remembers positions it has already seen, and knows about jumps when it counts steps to the goal. The best thing I found by testing: hold on to your walls. Spending them early loses the race.

It is a strong engine, not a solved one. Nobody can prove a Quoridor AI is unbeatable, the game is too big. What I can say is that in matches at equal thinking time it beat my first version 52 games to 8.

## Tests

```
npm test
```

- `test/rules.test.js` checks the rules against a second, separate implementation.
- `test/search.test.js` checks the AI always plays legal moves and handles a few must-win spots.
- `node test/arena.js` plays two engine versions against each other.
