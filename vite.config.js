import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      'hugeicons-react': path.resolve(__dirname, 'node_modules/hugeicons-react/dist/esm/hugeicons-react.js')
    }
  }
})