import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/react_exam/',
  test: {
    environment: 'jsdom',
    setupFiles: './src/setupTests.js',
  },
})
