import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  appType: 'mpa',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react'
        },
      },
    },
  },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'journal-ssg',
      apply: 'serve',
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          const path = new URL(req.url || '/', 'http://localhost').pathname
          const feed = ['/rss.xml', '/sitemap.xml', '/robots.txt'].includes(path)
          if (!feed && !req.headers.accept?.includes('text/html')) return next()
          try {
            const { collect } = await server.ssrLoadModule('/scripts/content.ts')
            const routes = collect()
            if (feed) {
              const { feeds } = await server.ssrLoadModule('/scripts/feeds.ts')
              res.setHeader('Content-Type', path.endsWith('xml') ? 'application/xml' : 'text/plain')
              return res.end(feeds(routes).get(path))
            }
            const { render } = await server.ssrLoadModule('/scripts/render.tsx')
            const template = await server.transformIndexHtml(path, readFileSync('index.html', 'utf8'))
            const page = routes.get(path.replace(/index\.html$/, '')) || routes.get(path + '/')
            res.statusCode = page ? 200 : 404
            res.setHeader('Content-Type', 'text/html; charset=utf-8')
            res.end(render(template, page ?? routes.get('/404.html')))
          } catch (error) {
            next(error)
          }
        })
      },
      handleHotUpdate({ file, server }) {
        if (file.endsWith('.md')) server.ws.send({ type: 'full-reload' })
      },
    },
  ],
})
