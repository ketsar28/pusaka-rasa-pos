import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    include: ['hugeicons-react']
  },
  build: {
    commonjsOptions: {
      include: [/hugeicons-react/, /node_modules/]
    }
  }
})