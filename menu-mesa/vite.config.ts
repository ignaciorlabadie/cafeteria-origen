import react from '@vitejs/plugin-react'
import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // API GraphQL de Cafetería Origen (spec 023, FR-007). Sin changeOrigin:
      // el middleware anti-CSRF compara Origin con Host, y reescribir el Host
      // a localhost:3000 haría que rechace las mutaciones con 403.
      '/graphql': {
        target: 'http://localhost:3000',
        changeOrigin: false,
      },
    },
  },
  test: {
    environment: 'jsdom',
    environmentOptions: {
      jsdom: {
        url: 'http://localhost:5173/',
      },
    },
    setupFiles: './src/test/setup.ts',
    clearMocks: true,
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
})
