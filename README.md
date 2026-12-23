# Endgame Chess Training

A responsive chess practice app with legal move validation, Stockfish analysis, difficulty settings, move reviews, and opening lessons with playable variations. The board continuously shows whose turn it is and surfaces the engine's best move in SAN notation.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Verify production assets with `npm run build` and authored app code with `npm run lint`.

## Features

- Play legal moves against Stockfish at Beginner, Club player, or Advanced strength.
- Review evaluation, the best move and continuation, move history, and move-quality coaching.
- Toggle blunder alerts and show or hide move-type labels.
- Switch between light and dark themes; board motion respects reduced-motion preferences.
- Study the Italian Game, Sicilian Defense, and Queen's Gambit with main lines and variations.
- Train a repertoire of 13 gambits. Choose to play as White or Black and play against a Stockfish-powered opponent that uses the opposite color.
- Gambit practice identifies incorrect deviations, explains the compensation, and continues with coached training.
- Autosave the current game and progression locally; keep the latest 10 games and resume any saved position.
- Export a JSON backup and import it on another device. Automatic cloud sync requires a cloud account/backend and is not configured in this version.

The Stockfish 19 lite single-threaded worker and WASM binary are served locally from `public/`; engine analysis does not require a server API. The Cburnett chess-piece artwork is from Chessground. GPL-3.0 notices and source links are in `public/stockfish-LICENSE.txt` and `public/chessground-LICENSE.txt`.