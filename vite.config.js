import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'serve-local-assets',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const diceTextThemeMatch = req.url
            .split('?')[0]
            .match(/^\/assets\/dice-box\/themes\/dice-text-([0-9a-fA-F]{6})\/(theme\.config\.json|diffuse-(?:light|dark)\.svg)$/);

          if (diceTextThemeMatch) {
            const [, hexColor, assetName] = diceTextThemeMatch;
            if (assetName === 'theme.config.json') {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({
                name: `Custom Text #${hexColor.toUpperCase()}`,
                systemName: `dice-text-${hexColor.toLowerCase()}`,
                extends: 'default',
                material: {
                  type: 'color',
                  diffuseTexture: { light: 'diffuse-light.svg', dark: 'diffuse-dark.svg' },
                  diffuseLevel: 1
                },
                diceAvailable: ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100']
              }));
              return;
            }

            res.setHeader('Content-Type', 'image/svg+xml');
            res.end(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><defs><filter id="tint"><feFlood flood-color="#${hexColor}" result="color"/><feComposite in="color" in2="SourceAlpha" operator="in"/></filter></defs><image width="1024" height="1024" href="/assets/dice-box/themes/default/diffuse-light.png" filter="url(#tint)"/></svg>`);
            return;
          }

          if (req.url.startsWith('/local-source/')) {
            // Extract the path from the URL
            // URL format: /local-source/D:/Path/To/File.webp
            let filePath = decodeURIComponent(req.url.slice('/local-source/'.length));

            // Clean up paths that might start with a leading slash on Windows (e.g. /D:/...)
            if (filePath.startsWith('/') && filePath.match(/^\/[A-Za-z]:/)) {
              filePath = filePath.slice(1);
            }

            if (fs.existsSync(filePath)) {
              const ext = path.extname(filePath).toLowerCase();
              const mimeTypes = {
                '.webp': 'image/webp',
                '.png': 'image/png',
                '.jpg': 'image/jpeg',
                '.jpeg': 'image/jpeg',
                '.gif': 'image/gif',
                '.svg': 'image/svg+xml',
                '.mp3': 'audio/mpeg',
                '.wav': 'audio/wav',
                '.ogg': 'audio/ogg',
                '.json': 'application/json'
              };

              res.setHeader('Content-Type', mimeTypes[ext] || 'application/octet-stream');
              res.setHeader('Access-Control-Allow-Origin', '*');
              fs.createReadStream(filePath).pipe(res);
              return;
            }
          }

          // API to list files (Foundry-style file browser)
          if (req.url.startsWith('/api/list-files')) {
            const url = new URL(req.url, `http://${req.headers.host}`);
            let dirPath = url.searchParams.get('path') || path.join(__dirname, 'public', 'assets');

            // Security: stay within project if possible, but allow absolute paths for local dev
            if (dirPath === 'root') dirPath = path.join(__dirname, 'public', 'assets');

            try {
              if (fs.existsSync(dirPath) && fs.statSync(dirPath).isDirectory()) {
                const items = fs.readdirSync(dirPath).map(item => {
                  const itemPath = path.join(dirPath, item);
                  const stats = fs.statSync(itemPath);
                  return {
                    name: item,
                    path: itemPath,
                    isDirectory: stats.isDirectory(),
                    size: stats.size
                  };
                });
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({
                  currentPath: dirPath,
                  parentPath: path.dirname(dirPath),
                  items
                }));
                return;
              }
            } catch (err) {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: err.message }));
              return;
            }
          }
          next();
        });
      }
    }
  ],
  base: './',
  server: {
    port: 5173,
    host: true,
    watch: {
      ignored: ['**/dist/**']
    },
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    assetsDir: 'assets',
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalizedId = id.replace(/\\/g, '/');

          if (normalizedId.includes('/node_modules/')) {
            if (normalizedId.includes('/react/') || normalizedId.includes('/react-dom/')) {
              return 'vendor-react';
            }

            return 'vendor';
          }

          if (normalizedId.includes('/src/data/monster_playbooks/')) return 'monster-playbooks';
          if (normalizedId.includes('/src/systems/ai/')) return 'ai';
          if (normalizedId.includes('/src/context/GameContext/reducers/combat/specialActions/')) return 'class-actions';
          if (normalizedId.includes('/src/context/GameContext/')) return 'game-context';
          if (normalizedId.includes('/src/context/GauntletContext')) return 'gauntlet-context';
          if (normalizedId.includes('/src/components/GameBoard/')) return 'game-board';
          if (normalizedId.includes('/src/components/GauntletHUD/')) return 'gauntlet-hud';
          if (normalizedId.includes('/src/components/Gauntlet/RestPhase/sponsors/')) return 'gauntlet-sponsors';
          if (normalizedId.includes('/src/components/Gauntlet/RestPhase/merchants/')) return 'gauntlet-merchants';
          if (normalizedId.includes('/src/components/Gauntlet/RestPhase/tavern/')) return 'gauntlet-tavern';
          if (normalizedId.includes('/src/components/Gauntlet/RestPhase/encounters/')) return 'gauntlet-encounters';
          if (normalizedId.includes('/src/components/Gauntlet/RestPhase/')) return 'gauntlet-rest';
          if (normalizedId.includes('/src/components/Gauntlet/FactionQuests/')) return 'gauntlet-quests';
          if (normalizedId.includes('/src/components/Gauntlet/TutorialFight/')) return 'gauntlet-tutorial';
          if (normalizedId.includes('/src/components/Gauntlet/Stronghold/')) return 'gauntlet-stronghold';
          if (normalizedId.includes('/src/components/Gauntlet/')) return 'gauntlet';
          if (normalizedId.includes('/src/components/FactionWars/')) return 'faction-wars';
          if (normalizedId.includes('/src/components/Menu/')) return 'menu';
          if (normalizedId.includes('/src/components/RightSidePanel/')) return 'right-panel';
          if (normalizedId.includes('/src/components/Charactermancer/')) return 'charactermancer';
          if (normalizedId.includes('/src/systems/')) return 'systems';
          if (normalizedId.includes('/src/config/')) return 'config';
          if (normalizedId.includes('/src/utils/')) return 'utils';

          return undefined;
        },
        chunkFileNames: 'assets/js/[name]-[hash].js',
        entryFileNames: 'assets/js/[name]-[hash].js',
        assetFileNames: 'assets/[ext]/[name]-[hash].[ext]'
      }
    }
  },
  preview: {
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    }
  }
});
