# dnd_vtt3

D&D virtual tabletop built with React, Vite, Electron, and a small Node server.

## Start

```bash
npm install
npm run dev
```

Useful scripts:

- `npm run build` builds the Vite app into `dist/`.
- `npm run server` starts the local game server.
- `npm run electron:dev` starts the app in Electron.

## Project Layout

- `src/` - application source code.
- `public/assets/` - runtime game assets such as maps, monsters, compendium data, icons, music, and effects.
- `server/` - local multiplayer/server code.
- `assets/` - bundled desktop/build assets and legacy ruleset assets.
- `scripts/` - import and maintenance scripts.
- `scripts/legacy/` - older one-off helper scripts kept for reference.
- `docs/` and `documentation/` - technical notes and project documentation.
- `cline_docs/` - story, planning, and generation material.

Generated folders such as `node_modules/` and `dist/` are ignored.

