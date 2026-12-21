import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, Plugin } from 'vite';

const pkgPath = path.resolve(import.meta.dirname, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
const APP_VERSION = String(pkg.version || '1.0.0').trim();
const APP_BUILT_AT = new Date().toISOString();
const APP_BUILD_ID = `${APP_VERSION}+${Date.now().toString(36)}`;

function appVersionManifestPlugin(): Plugin {
  const payload = JSON.stringify(
    {
      version: APP_VERSION,
      buildId: APP_BUILD_ID,
      builtAt: APP_BUILT_AT,
    },
    null,
    2
  );

  return {
    name: 'app-version-manifest',
    configureServer(server) {
      server.middlewares.use('/version.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.end(payload);
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use('/version.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.end(payload);
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: payload,
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), appVersionManifestPlugin()],
  define: {
    __APP_VERSION__: JSON.stringify(APP_VERSION),
    __APP_BUILD_ID__: JSON.stringify(APP_BUILD_ID),
    __APP_BUILT_AT__: JSON.stringify(APP_BUILT_AT),
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, '.'),
    },
  },
  server: {
    port: 3000,
    host: '0.0.0.0',
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
    allowedHosts: [
      'digital.nasdemsulut.io',
      '.nasdemsulut.io',
      'localhost',
      '127.0.0.1',
    ],
  },
  preview: {
    port: 3000,
    host: '0.0.0.0',
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
    allowedHosts: [
      'digital.nasdemsulut.io',
      '.nasdemsulut.io',
      'localhost',
      '127.0.0.1',
    ],
  },
});
