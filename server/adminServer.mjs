import { fileURLToPath } from 'node:url'
import { createVaultService, loadSiteEnv } from './vaultCore.mjs'
import { createSiteServer } from './siteServer.mjs'

loadSiteEnv()
const distDir = fileURLToPath(new URL('../dist/', import.meta.url))
const port = Number(process.env.PORT || 4173)
const host = process.env.DELTA_HOST || '127.0.0.1'
const vault = createVaultService()
const server = createSiteServer(distDir, vault)

server.listen(port, host, () => {
  console.log(`[DELTA-INSTITUTE] Server online at http://${host}:${server.address().port}`)
  if (process.env.SMTP_HOST || process.env.SITE_OWNER_EMAIL) {
    vault.startMessageScheduler().catch(() => {
      console.error('[留言] 未启动邮件汇总，请检查 Node 版本、SMTP 配置和 MESSAGE_DIGEST_TIME。')
    })
  }
})

let closing = false
function shutdown() {
  if (closing) return
  closing = true
  const timeout = setTimeout(() => server.closeAllConnections(), 5000)
  timeout.unref()
  server.close(async () => {
    clearTimeout(timeout)
    try {
      await vault.close()
    } catch {
      console.error('[留言] 关闭服务时出现错误。')
      process.exitCode = 1
    }
  })
}
process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
