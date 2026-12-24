import { defineConfig } from 'vite'
import { render } from './src/render.js'
export default defineConfig({
  plugins: [{ name: 'content', transformIndexHtml: { order: 'pre', handler: (html) => render(html) } }],
  build: { target: 'es2020' },
})
