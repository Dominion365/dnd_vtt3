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
        manualChunks: undefined, // Disable automatic code splitting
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