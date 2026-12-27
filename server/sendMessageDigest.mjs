import { existsSync } from 'node:fs'
import { createVaultService, loadSiteEnv } from './vaultCore.mjs'

loadSiteEnv()
// A manual check on a fresh install must not initialize the administrator account.
if (!existsSync(new URL('./data/messages.sqlite', import.meta.url))) {
  console.log('没有未通知的留言，已跳过发送。')
} else {
  const vault = createVaultService()
  try {
    const count = await vault.sendMessageDigest()
    console.log(count ? `已汇总 ${count} 条新留言并发往站长邮箱。` : '没有未通知的留言，已跳过发送。')
  } catch {
    console.error('留言汇总未完成。请检查 SMTP、数据库及是否有其他汇总任务正在运行。')
    process.exitCode = 1
  } finally {
    await vault.close()
  }
}
