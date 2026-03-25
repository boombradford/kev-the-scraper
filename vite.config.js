import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { readFileSync } from 'fs'
import { resolve } from 'path'

// Plugin to serve API routes locally in dev (mirrors Vercel serverless functions)
function localApiPlugin() {
  return {
    name: 'local-api',
    configureServer(server) {
      // Load .env
      const env = loadEnv('development', process.cwd(), '')

      server.middlewares.use(async (req, res, next) => {
        // Only handle /api/* routes (except /api/rss which is proxied)
        if (!req.url?.startsWith('/api/') || req.url?.startsWith('/api/rss')) {
          return next()
        }

        // Parse the route name
        const routeName = req.url.replace('/api/', '').split('?')[0]
        const apiFilePath = resolve(process.cwd(), `api/${routeName}.js`)

        try {
          // Read request body for POST
          let body = ''
          if (req.method === 'POST') {
            body = await new Promise((resolve) => {
              let data = ''
              req.on('data', chunk => data += chunk)
              req.on('end', () => resolve(data))
            })
          }

          // Create mock req/res for the handler
          const mockReq = {
            method: req.method,
            body: body ? JSON.parse(body) : {},
            headers: req.headers,
            query: Object.fromEntries(new URL(req.url, 'http://localhost').searchParams)
          }

          const headers = {}
          let statusCode = 200
          let responseBody = null
          let sent = false

          const mockRes = {
            setHeader: (key, value) => { headers[key] = value },
            status: (code) => {
              statusCode = code
              return mockRes
            },
            json: (data) => {
              if (sent) return
              sent = true
              res.writeHead(statusCode, { ...headers, 'Content-Type': 'application/json' })
              res.end(JSON.stringify(data))
            },
            send: (data) => {
              if (sent) return
              sent = true
              res.writeHead(statusCode, headers)
              res.end(data)
            },
            end: () => {
              if (sent) return
              sent = true
              res.writeHead(statusCode, headers)
              res.end()
            }
          }

          // Set env vars for the handler (persist for the process)
          Object.assign(process.env, env)

          // Dynamically import the handler (with cache busting for HMR)
          const mod = await import(`${apiFilePath}?t=${Date.now()}`)
          await mod.default(mockReq, mockRes)

        } catch (error) {
          console.error(`API error [${routeName}]:`, error.message)
          if (!res.headersSent) {
            res.writeHead(500, { 'Content-Type': 'application/json' })
            res.end(JSON.stringify({ error: error.message }))
          }
        }
      })
    }
  }
}

export default defineConfig({
  plugins: [
    react(),
    localApiPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'og-image.png'],
      manifest: {
        name: 'Kevin - AI News Reader',
        short_name: 'Kevin',
        description: 'Your friendly AI-powered RSS reader. Cut through the noise. Read what matters.',
        theme_color: '#1a1a1a',
        background_color: '#0a0a0a',
        display: 'standalone',
        orientation: 'portrait',
        categories: ['news', 'productivity', 'utilities'],
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          }
        ]
      }
    })
  ],
  server: {
    proxy: {
      '/api/rss': {
        target: 'https://api.rss2json.com/v1/api.json',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/rss/, '')
      }
    }
  }
})
