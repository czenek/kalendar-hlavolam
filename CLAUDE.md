# Calendar puzzle

See [README.md](README.md) for the overview.

- The page must keep working from `file://`: no dependencies, no fetch, no ES modules.
- UI is in Czech; code and docs are in English.
- Keep one screen without named modes or long explanations: playing is the default, Nápověda switches guidance on; the main purpose is guiding work with the real wooden puzzle.
- The user does not want pre-computed layouts ("bases"); suggestions come from live solving.
- After changing `solver.js` or `game.js`, run `node test.js --stamp` (updates the `?v=` hashes in `index.html`
  that keep browsers from using an old cached script).
