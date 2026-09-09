import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'logo-v2.png'],
      manifest: {
        name: 'Nuestra Finanza',
        short_name: 'Finanzas',
        description: 'Gestor financiero exclusivo para parejas.',
        theme_color: '#EAF6F5',
        background_color: '#EAF6F5',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          {
            src: 'logo-v2.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ]
})
