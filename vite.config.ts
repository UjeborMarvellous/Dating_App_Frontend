import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => {
    return {
      server: {
        port: 3000,
        host: '0.0.0.0', // Listen on all interfaces
        allowedHosts: [
          'revealme.online',
          'revealme.fun',
          'revealme.de',
          'revealme.chat'
        ],
      },
      preview: {
        allowedHosts: [
          'revealme.online',
          'revealme.fun',
          'revealme.de',
          'revealme.chat'
        ],
      },
      plugins: [
        react(),
        VitePWA({
          registerType: 'autoUpdate',
          includeAssets: [
            'icons/icon-192.png',
            'icons/icon-512.png',
            'icons/icon-maskable-512.png',
            'icons/apple-touch-icon.png',
            'icons/favicon.ico',
          ],
          manifest: {
            name: 'Reveal',
            short_name: 'Reveal',
            description: 'Reveal — date deeper.',
            theme_color: '#0c0a09',
            background_color: '#0c0a09',
            display: 'standalone',
            orientation: 'portrait',
            start_url: '/',
            scope: '/',
            icons: [
              { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
              { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
              { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            ],
          },
          workbox: {
            navigateFallback: '/index.html',
            globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest}'],
            runtimeCaching: [
              {
                urlPattern: /^https:\/\/reveal-api-test\.ujebormarvellous\.workers\.dev\/(?:photos\/[^/]+\/data|media\/.+)/i,
                handler: 'CacheFirst',
                options: {
                  cacheName: 'reveal-media',
                  expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
                  cacheableResponse: { statuses: [0, 200] },
                },
              },
              {
                urlPattern: /^https:\/\/reveal-api-test\.ujebormarvellous\.workers\.dev\/.*/i,
                handler: 'NetworkFirst',
                options: {
                  cacheName: 'api-cache',
                  expiration: { maxEntries: 100, maxAgeSeconds: 60 * 5 },
                  cacheableResponse: { statuses: [0, 200] },
                },
              },
              {
                urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
                handler: 'StaleWhileRevalidate',
                options: {
                  cacheName: 'google-fonts',
                  expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
                  cacheableResponse: { statuses: [0, 200] },
                },
              },
            ],
          },
        }),
      ],
      resolve: {
        alias: {
          '@': path.resolve(__dirname, 'src'),
        }
      }
    };
});
