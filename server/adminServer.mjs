import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createVaultService } from './vaultCore.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.resolve(__dirname, '../dist')
const port = Number(process.env.PORT || 4173)
const host = process.env.DELTA_HOST || '127.0.0.1'
const vault = createVaultService()

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
}

const server = http.createServer((req, res) => {
  serve(req, res).catch(() => {
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Internal server error')
  })
})

async function serve(req, res) {
  let pathname
  try {
    pathname = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname)
  } catch {
    res.writeHead(400)
    res.end('Bad request')
    return
  }
  if (await vault.handleApiRequest(req, res)) return

  // Security rule: /admin returns real HTTP 404 (never redirects to /delta-vault)
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    res.writeHead(404, {
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end('404 // SECTOR UNMAPPED')
    return
  }

  const safeRel = path.normalize(pathname).replace(/^(\.\.(\/|\\|$))+/, '')
  let filePath = path.join(distDir, safeRel)
  if (!filePath.startsWith(distDir)) {
    res.writeHead(403)
    res.end('Forbidden')
    return
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase()
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
    })
    fs.createReadStream(filePath).pipe(res)
    return
  }

  const indexHtml = path.join(distDir, 'index.html')
  if (fs.existsSync(indexHtml)) {
    const isVaultRoute = pathname.startsWith('/delta-vault')
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      ...(isVaultRoute ? { 'X-Robots-Tag': 'noindex, nofollow, noarchive' } : {}),
    })
    fs.createReadStream(indexHtml).pipe(res)
    return
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.end('Build not found. Run `pnpm build` first.')
}

server.listen(port, host, () => {
  console.log(`[DELTA-INSTITUTE] Server online at http://${host}:${port}`)
})
