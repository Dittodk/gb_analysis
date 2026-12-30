import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  build: { chunkSizeWarningLimit: 1300, rollupOptions: { output: { manualChunks: { echarts: ['echarts'], react: ['react', 'react-dom', 'react-router-dom'] } } } },
})
