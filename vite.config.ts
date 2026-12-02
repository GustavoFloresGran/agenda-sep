import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build`        -> pasta dist/ para o GitHub Pages (base relativa)
// `npm run build:single` -> um único index.html com tudo embutido (prévia)
// `npm run build:gas`    -> um único arquivo para o painel no Google Apps Script
//                           (publicado em dist/painel-gas.html; o Code.gs só usa versões aprovadas)
const UM_ARQUIVO: Record<string, string> = { single: 'dist-single', gas: 'dist-gas' }
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), ...(UM_ARQUIVO[mode] ? [viteSingleFile()] : [])],
  build: { outDir: UM_ARQUIVO[mode] ?? 'dist' },
}))
