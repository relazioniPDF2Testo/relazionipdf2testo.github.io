import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/',
  build: {
    target: 'es2022',
    outDir: 'dist',
    chunkSizeWarningLimit: 2000,
  },
  worker: { format: 'es' },
  plugins: [
    VitePWA({
      // l'aggiornamento si applica solo quando si torna alla prima schermata (vedi main.js)
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        name: 'Dal PDF al testo',
        short_name: 'PDF al testo',
        description: 'Trasforma documenti PDF, scansionati o digitali, in testo, Word o Markdown. Tutto sul computer, anche senza internet.',
        lang: 'it',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#EEEEEC',
        theme_color: '#1F44B8',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // tutto ciò che serve per lavorare senza rete: OCR, modello italiano, PDF.js, font
        globPatterns: ['**/*.{js,mjs,css,html,woff2,png,svg,gz,bcmap,pfb,ttf,wasm,icc,webmanifest}'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        navigateFallback: '/index.html',
      },
    }),
  ],
});
