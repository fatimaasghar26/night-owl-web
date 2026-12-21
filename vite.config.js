import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // In development, requests to /api/... are forwarded to the Express server (port 5050),
    // so the website can call the API as if it were on the same address.
    proxy: {
      '/api': 'http://localhost:5050',
    },
  },
})
