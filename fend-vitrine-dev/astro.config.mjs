import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import node from '@astrojs/node';

export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  compressHTML: true,
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    envPrefix: ['PUBLIC_', 'VITE_'],
    server: {
      host: '0.0.0.0',
      allowedHosts: [
        '.trycloudflare.com',
        '.loca.lt',
      ],
    },
    hmr: {
      host: '0.0.0.0',
    },
    build: {
      cssMinify: true,
      minify: true,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('lucide-react')) return 'icons';
            if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) return 'react-vendor';
            if (id.includes('node_modules/zustand/')) return 'state';
          },
        },
      },
    },
  },
});
