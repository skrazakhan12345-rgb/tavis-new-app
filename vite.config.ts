import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'virtual-pwa-register-mock',
      resolveId(id) {
        if (id === 'virtual:pwa-register') return '\0virtual:pwa-register';
      },
      load(id) {
        if (id === '\0virtual:pwa-register') {
          return 'export function registerSW() { return () => {}; }';
        }
      },
    },
  ],
  server: {
    port: 3000,
    host: '0.0.0.0',
  },
});
