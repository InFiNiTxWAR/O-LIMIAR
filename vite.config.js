
import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig({
  base: '/O-LIMIAR/',

  devtools: {
    apply: 'serve',
  },

  build: {
    rollupOptions: {
      input: {
        index: resolve(process.cwd(), 'index.html'),
        ficha: resolve(process.cwd(), 'ficha.html'),
        mestre: resolve(process.cwd(), 'mestre.html'),
        votacao: resolve(process.cwd(), 'votacao.html'),
      },
    },
  },
})
