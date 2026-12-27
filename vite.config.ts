import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { createVaultService, loadSiteEnv } from './server/vaultCore.mjs'

function deltaVaultPlugin(): Plugin {
  const attachMiddleware = (middlewares: {
    use: (fn: (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse, next: () => void) => void) => void
  }) => {
    loadSiteEnv()
    const vault = createVaultService()
    middlewares.use((req, res, next) => {
      const url = req.url || '/'
      if (url === '/admin' || url.startsWith('/admin/') || url.startsWith('/admin?')) {
        res.writeHead(404, {
          'Content-Type': 'text/plain; charset=utf-8',
          'X-Robots-Tag': 'noindex, nofollow',
          'X-Content-Type-Options': 'nosniff',
        })
        res.end('404 // SECTOR UNMAPPED')
        return
      }
      vault
        .handleApiRequest(req, res)
        .then((handled) => {
          if (!handled) next()
        })
        .catch(() => {
          if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ error: 'VAULT_SERVICE_ERROR' }))
        })
    })
    return vault
  }

  return {
    name: 'delta-vault-security-api',
    configureServer(server) {
      const vault = attachMiddleware(server.middlewares)
      server.httpServer?.once('close', () => void vault.close())
    },
    configurePreviewServer(server) {
      const vault = attachMiddleware(server.middlewares)
      server.httpServer.once('close', () => void vault.close())
    },
  }
}

export default defineConfig({
  plugins: [react(), deltaVaultPlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    host: '127.0.0.1',
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/server/**'] },
  },
  preview: { port: 4173, host: '127.0.0.1' },
})
