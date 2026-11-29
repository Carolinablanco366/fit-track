import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import type { Plugin } from 'vite'

/**
 * La hoja de estilos principal no bloquea el primer dibujo: así la pantalla
 * de carga (con sus estilos dentro del HTML) aparece apenas llega la página.
 * La app espera a que los estilos estén listos antes de mostrarse (main.tsx).
 */
const estilosNoBloqueantes = (): Plugin => ({
  name: 'estilos-no-bloqueantes',
  enforce: 'post',
  transformIndexHtml(html) {
    return html.replace(
      /<link rel="stylesheet" crossorigin href="([^"]+)">/g,
      '<link rel="preload" as="style" crossorigin href="$1"><link rel="stylesheet" crossorigin href="$1" media="print" onload="this.media=\'all\'">',
    )
  },
})

// En GitHub Pages la app vive en /fit-track/; en local, en la raíz.
const base = process.env.BASE_PATH ?? '/'

import pkg from './package.json' with { type: 'json' }

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        // Librerías en archivos propios: cambian poco y quedan en caché entre versiones.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (/[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return 'react'
          if (id.includes('react-router')) return 'router'
          if (id.includes('dexie')) return 'dexie'
          if (id.includes('zod')) return 'zod'
          return 'vendor'
        },
      },
    },
  },
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  base,
  plugins: [
    estilosNoBloqueantes(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: base,
        name: 'FIT BY CARO',
        short_name: 'FIT BY CARO',
        description: 'Tus entrenamientos, tu progreso.',
        lang: 'es',
        dir: 'ltr',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#F4F3F6',
        background_color: '#F4F3F6',
        categories: ['health', 'fitness', 'lifestyle'],
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Las pantallas de arranque de iOS las descarga el sistema al instalar: no hace falta precargarlas.
        globIgnores: ['**/splash/**'],
        navigateFallback: 'index.html',
      },
    }),
  ],
})
