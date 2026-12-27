/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// The game is served from https://apgamer02.github.io/shadow-paw/
export default defineConfig({
  base: '/shadow-paw/',
  // three.js alone is about 550 kB, so a single game bundle is expected.
  build: { chunkSizeWarningLimit: 900 },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon.svg'],
      manifest: {
        name: "Shadow Paw: Miko's Night Mission",
        short_name: 'Shadow Paw',
        description: 'A 3D ninja cat adventure across the rooftops at night.',
        theme_color: '#070b1e',
        background_color: '#070b1e',
        display: 'fullscreen',
        orientation: 'landscape',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,png,svg,json}'] },
    }),
  ],
  test: { include: ['tests/**/*.test.ts'] },
});
