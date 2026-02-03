import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:8005',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      }
    }
  },
  // Build configuration for OpenShift
  build: {
    outDir: 'dist',
    sourcemap: false,
    // Ensure environment variables are available at build time
    // They'll be replaced during the build process
  },
  // Define environment variables that should be available
  define: {
    // Vite will replace these at build time
    // For OpenShift, we use ConfigMap values that are set as env vars during build
  }
})

