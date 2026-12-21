import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/uploads": {
        target: "http://192.168.1.66:3000",
        // target: "https://fabled-darkslateblue-antelope-48.hostingersite.com",
        changeOrigin: true,
      },
    },
  },
});
