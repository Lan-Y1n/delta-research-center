import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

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

function outside(root, filename) {
  const relative = path.relative(root, filename)
  return relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)
}

function fail(res, status, message) {
  if (res.destroyed || res.writableEnded) return
  if (res.headersSent) return res.destroy()
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.end(message)
}

function streamFile(res, filename) {
  const stream = fs.createReadStream(filename)
  stream.once('error', err => {
    if (err.code === 'ENOENT') fail(res, 404, 'Not found')
    else fail(res, 500, 'File unavailable')
  })
  res.once('close', () => stream.destroy())
  res.setHeader('Content-Type', MIME[path.extname(filename).toLowerCase()] || 'application/octet-stream')
  stream.pipe(res)
}

async function serve(req, res, root, vault) {
  let pathname
  try {
    // Check the raw request target before URL parsing normalizes dot segments.
    pathname = decodeURIComponent((req.url || '/').split('?', 1)[0])
  } catch {
    return fail(res, 400, 'Bad request')
  }
  if (!pathname.startsWith('/') || pathname.startsWith('//') || /[\0\\]/.test(pathname)) {
    return fail(res, 400, 'Bad request')
  }
  if (pathname.split('/').some(part => part === '..')) return fail(res, 403, 'Forbidden')
  if (await vault.handleApiRequest(req, res)) return

  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  if (pathname === '/admin' || pathname.startsWith('/admin/') || pathname.startsWith('/delta-vault')) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive')
    if (!pathname.startsWith('/delta-vault')) return fail(res, 404, '404 // SECTOR UNMAPPED')
  }

  const requested = path.resolve(root, '.' + pathname)
  if (outside(root, requested)) return fail(res, 403, 'Forbidden')
  const stat = await fs.promises.stat(requested).catch(err => {
    if (err.code !== 'ENOENT' && err.code !== 'ENOTDIR') throw err
  })
  if (!stat?.isFile() && /^\/(assets|fonts|images)\//.test(pathname)) {
    return fail(res, 404, 'Not found')
  }
  const target = stat?.isFile() ? requested : path.join(root, 'index.html')
  const realFile = await fs.promises.realpath(target)
  if (outside(root, realFile)) return fail(res, 403, 'Forbidden')
  streamFile(res, realFile)
}

export function createSiteServer(distDir, vault) {
  const root = fs.existsSync(distDir) ? fs.realpathSync(distDir) : path.resolve(distDir)
  return http.createServer((req, res) => {
    serve(req, res, root, vault).catch(err => {
      if (err.code === 'ENOENT') fail(res, 404, 'Build not found. Run pnpm build first.')
      else fail(res, 500, 'Internal server error')
    })
  })
}
