// Pruebas de compuerta (npm test): rápidas, sin red ni navegador. Corren en el pre-commit
// (.githooks/pre-commit) y en el deploy. Las de navegador están en scripts/e2e.mjs.
import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname) },
  },
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    environment: 'node',
  },
})
