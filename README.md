# Endgame Chess Training

A responsive chess practice app with legal move validation, Stockfish analysis, difficulty settings, move reviews, and opening lessons with playable variations.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Production assets can be checked with `npm run build`; authored app code can be checked with `npm run lint`.

## Included in this first version

- Click a piece and destination square to make legal moves against Stockfish.
- Choose Beginner, Club player, or Advanced engine settings.
- Review evaluation, best line, move history, and a short move-quality note.
- Study the Italian Game, Sicilian Defense, and Queen's Gambit, including a main line and a variation.
- Use the board and opening controls on desktop or mobile.

The Stockfish 19 lite single-threaded worker and WASM binary are served locally from `public/`; engine analysis does not require a server API. The Cburnett chess-piece artwork is from Chessground. Their GPL-3.0 notices and source links are in `public/stockfish-LICENSE.txt` and `public/chessground-LICENSE.txt`.

Saves are stored in the browser's local storage. Use **Saved** to export a JSON backup and import it on another device. Automatic cross-device sync is not configured in this version because it requires a cloud account/backend.
# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
