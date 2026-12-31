import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ command, mode }) => {
  if (command === 'build') {
    const url = loadEnv(mode, process.cwd()).VITE_API_BASE_URL;
    if (!url || /localhost|127\.0\.0\.1/.test(url)) {
      throw new Error('Set VITE_API_BASE_URL to the live API URL (ending in /api) before building.');
    }
  }
  return { plugins: [react(), tailwindcss()], server: { port: 5173 } };
});