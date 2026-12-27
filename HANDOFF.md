# 德尔塔研究中心 · 开发交接

更新于 2026-12-27（北京时间）。本次交接版本为 `v1.01`，对应 `package.json` 中的 `1.0.1`。基于 `v1.0`（`dd13eab`）新增 QQ 私密留言、站长回复和定时邮件汇总，并修复本轮清单中的 16 项问题。本次仅更新 Git 仓库，未部署上线。

## 现在使用哪套服务

门户运行在 React 18、React Router 6、Vite 5、Tailwind CSS 3 和 Framer Motion 11 上。后台、QQ 登录、留言和邮件均在根目录的单机 Node 服务中。仓库另存的 `backend-blueprint/` 和 `BACKEND_DEPLOYMENT_PROMPT.md` 是独立参考，当前运行包不含这套 Next.js、Payload、PostgreSQL 和 Docker 蓝图。无需迁移现有后台账号。

联络页 `/cooperation#messages` 提供 QQ 私密留言。只有原作者和站长可见，留言及回复各限 1 至 1000 个 Unicode 码点。管理员在 `/delta-vault` 的「07 · 访客留言」对每条留言回复一次。访客重新登录或刷新列表即可看到回复。邮件只发给站长。

## 从干净目录开始

1. 安装 **Node.js ≥22.18.0**，推荐 22.18+ 的 22.x 或 24 LTS。项目使用 TypeScript `^5.9.3` 严格检查，`erasableSyntaxOnly` 要求至少 5.8。服务端直接运行可擦除类型的 TypeScript，使用 Node 内置 SQLite 和 Nodemailer `^11.4.0`。`@types/nodemailer` `^8.0.2` 仅用于开发。Node 22 可能提示 SQLite 仍处于实验阶段。
2. 在根目录用 `pnpm install --frozen-lockfile` 安装依赖，也可用 `npm install`。重新构建前安装开发依赖，运行正式服务时保留运行时依赖。部署步骤见 [README](README.md) 和 [跨机迁移说明](MIGRATION_README.md)。
3. **全新站点**先将 `.env.example` 复制为根目录的 .env，在本地文件或服务进程中设置 `DELTA_ADMIN_KEY`。本地开发、Vite 预览和生产服务均拒绝在没有有效初始口令时创建管理员。单独构建和自检无需真实口令。
4. **迁移旧站**先停服，安全恢复完整的 server/data/ 和原有环境密钥再启动。已有管理员认证记录优先，修改环境变量不会重置口令。若仍沿用早期版本的初始口令，请先在「06 · 合作页与安全中心」轮换。不要删除已有认证文件或替换加密密钥。
5. 开发用 `npm run dev`，访问本机 5173 端口。正式预览先运行 `npm run build`，再运行 `npm run start`，访问本机 4173 端口。Windows 使用 `start.bat`，Bash 使用 `start.sh`。两者都接受 `--dev` 和 `--build`。默认复用已有构建，源码变化后须重新打包。
6. 开发、预览和生产服务共用同一份持久数据。换端口无法隔离数据，测试写入应在临时副本完成。单机只运行一个正式服务进程，退出时使用 Ctrl+C 或 SIGTERM，等待服务停止后再备份。

### 根目录的全部 8 个脚本

用 `npm run <脚本名>` 或 `pnpm run <脚本名>` 调用。以 `package.json` 为准。

| 脚本名 | 实际命令 | 用途 |
| --- | --- | --- |
| `dev` | `vite` | 开发服务及 API，不调度邮件 |
| `build` | `tsc -b && vite build` | 检查类型并生成生产文件 |
| `preview` | `vite preview` | Vite 预览及 API，不调度邮件 |
| `start` | `node server/adminServer.mjs` | 静态资源、SPA、API 和每日汇总 |
| `check:vault` | `node server/selfCheck.mjs` | 临时目录检查认证、存储、内容校验、静态路径和限流 |
| `check:messages` | `node --test server/messages.test.mjs` | 临时数据库和模拟 QQ、SMTP，检查访客隔离、回复与调度 |
| `digest:messages` | `node server/sendMessageDigest.mjs` | 立即处理待通知留言，**有新留言且配置生效时会真实发信** |
| `typecheck` | `tsc -b --noEmit` | 检查前端、配置和服务端 TypeScript 类型 |

## 代码位置

| 入口 | 维护内容 |
| --- | --- |
| `src/App.tsx`、`src/pages/`、`src/components/Navbar.tsx` | 路由、页面、导航和锚点 |
| `src/data/types.ts`、`src/data/siteDefaultData.ts`、`src/context/SiteDataContext.tsx` | 数据结构、默认内容、公开数据请求和跨标签页同步 |
| `src/components/ProjectsCardSection.tsx`、`src/components/ProjectExplorerSearch.tsx` | 项目筛选和浏览器返回时的条件恢复 |
| `src/components/DirectorDeck3D.tsx`、`src/components/CenterIntroSections.tsx`、`src/components/visibleFrames.ts` | 首页卡片与中心介绍画廊的可见性调度 |
| `src/components/FrontierPrimitives.tsx`、`src/styles/index.css` | 滚动文字、减少动态效果和全局样式 |
| `public/fonts/ZCOOLKuHei.ttf`、`public/images/qq-connect.png` | 保留的本地字体与 QQ 登录图标。其他启用的字体由 Fontsource 打包 |
| `src/components/messages/`、`src/pages/CooperationPage.tsx`、`src/components/messages/VisitorMessages.tsx` | QQ 登录入口、当前访客的留言和回复 |
| `src/pages/AdminVaultPage.tsx`、`src/components/messages/MessageInbox.tsx` | 后台管理、社交账号字段、收件箱和回复 |
| `src/components/messages/MessageTools.tsx`、`shared/messages.ts` | 编辑器、列表、共享数据类型、字数与控制字符校验 |
| `vite.config.ts`、`server/adminServer.mjs`、`server/siteServer.mjs` | 开发及预览中间件、生产进程、静态文件边界和退出清理 |
| `server/vaultCore.mjs`、`server/vaultCore.d.mts`、`server/siteContent.mts`、`server/requestLimits.mts` | 后台鉴权、审计、加密、保存前校验和共用限流 |
| `server/messages/`、`server/messages/qq.mts`、`server/messages/service.mts`、`server/messages/store.mts` | QQ 授权、访客会话、访客和管理员各自的接口、SQLite |
| `server/messages/digest.mts`、`server/sendMessageDigest.mjs` | 汇总、SMTP、北京时间调度与手动命令 |
| `server/selfCheck.mjs`、`server/messages.test.mjs` | 两套可直接执行的隔离自检 |
| `.env.example`、`pnpm-lock.yaml`、`tsconfig.node.json` | 空配置模板、依赖锁定、服务端编译检查范围 |

## 环境变量

凭据仅在服务端使用。不要加 VITE_ 前缀，不要把密钥、认证文件、数据库或含内部备忘的完整导出放入公开目录。进程环境优先于根目录的 .env。更改后重启服务。启动脚本和 Vite 的端口参数应从命令行或进程环境设置。

| 环境变量 | 说明 |
| --- | --- |
| `PORT`、`DELTA_HOST` | Node 默认监听 127.0.0.1 的 4173 端口。Vite 开发默认 5173 |
| `NODE_ENV` | 正式部署设为 production，使用同一 HTTPS 域名提供前台和 API |
| `DELTA_ADMIN_KEY` | 仅在创建管理员时使用。去掉首尾空白后至少 10 个字符，原值最多 256 个 UTF-8 字节。首次成功启动后可移除 |
| `DELTA_VAULT_SECRET` | 已有站点沿用原值。未设置时服务使用数据目录内生成的本地密钥。切换来源会影响旧数据解密 |
| `DELTA_TRUSTED_PROXIES` | 默认不信任转发头。只填受控代理的确切 IP，以英文逗号分隔。代理需正确覆盖或追加实际来源，源站应限制直连 |
| `QQ_APP_ID`、`QQ_APP_KEY` | [QQ 互联](https://connect.qq.com/) 网站应用凭据。申请登录和 `get_user_info` 权限 |
| `QQ_CALLBACK_URL` | 正式 HTTPS 域名加 `/api/qq/callback`，与应用登记完全一致，不带端口、查询串、锚点或尾斜杠 |
| `SMTP_HOST`、`SMTP_PORT` | 发件服务器与端口。465 使用隐式 TLS，其余要求 STARTTLS |
| `SMTP_USER`、`SMTP_PASS` | SMTP 账号和密码或授权码 |
| `SMTP_FROM` | 可选，支持裸邮箱或显示名加尖括号内的邮箱。缺省使用 SMTP 账号，账号不是邮箱时必须填写 |
| `SITE_OWNER_EMAIL` | 单个站长收件地址，与前台公布的联系方式分开 |
| `MESSAGE_DIGEST_TIME` | 北京时间每天执行一次，24 小时制 HH:mm，默认 09:00，忽略两端空格 |

## 数据和运行边界

- 首次保存后网站使用加密存档，直接修改默认数据不会覆盖已经保存的内容。公开接口 `/api/content` 会去除内部备忘。保存全量内容前先验证结构，错误返回 400 并保留旧存档。恢复默认内容不清除访客和留言。
- 数据目录运行时生成，包含管理员认证记录 admin-auth.json、使用本地密钥时的 .vault.key、加密内容 site-content.enc、审计记录 audit.jsonl 和首次使用后生成的 messages.sqlite。备份完整目录及独立保存的环境密钥。后台的 JSON 导出不含访客与留言。
- 管理员使用独立的两小时会话。连续五次失败会锁定该 IP 十分钟。反向代理从 TCP 对端开始，向左逐一跳过受信地址。限流表按进程保存在内存中，每张表最多一万项。
- QQ 授权校验一次性 state 和应用身份，按唯一 OpenID 创建或更新 qq_users 记录。QQ 登录发起每 IP 每分钟最多 12 次。访客登录有效期 24 小时，独立 Cookie 固定启用 Secure。服务重启会清除两种会话。未经授权提交返回 401，写入还须匹配对应的 CSRF 令牌。
- messages 表关联访客。昵称、头像地址、正文和回复加密存储。OpenID、关联编号和时间属于数据库内部字段。每人每分钟最多提交 5 条，每小时最多 30 条。超额返回 429 及 Retry-After。临时断网保留当前页面的草稿，刷新或结束会话会清除。站长回复成功仅记录留言编号，异常审计不记录正文或凭据。
- 每日任务按启动时的最大待通知编号分批，每封最多 50 条。没有待通知记录就跳过。每批经 SMTP 接受后写入 notified_at，失败批和后续批次下次重试。运行期间新增的留言留到下一次。任务锁避免并发手动和定时发送。SMTP 接受后、数据库写入前如果进程崩溃，重试可能重复发送。未配置 SMTP 时可使用站内回复，停机错过的任务到下一个发送时刻处理。
- 默认首页展示精选项目和课题展位，完整宪章和常见问答在 `/about`。项目列表返回时恢复关键词、院所和状态，当前搜索范围为中文名、英文名和编号。`/contact` 转向联络页，`/admin` 返回 404。后台快捷键为 Ctrl + Shift + Alt + D。

## 本轮验收和后续事项

- Windows 下在 Node.js 22.18.0、22.23.5 和 24.24.0 上通过类型检查、生产构建、后台自检和 11 组留言测试。另在隔离目录使用 npm 10.9.9 全新安装并构建。启动脚本检查了当前版本和模拟低版本。服务端验证了无初始口令时拒绝启动、已有认证记录继续生效、写盘失败保留原口令、内容校验失败不覆盖、受信代理和锁定、静态目录越界拦截及文件流失败。SQLite 建表失败会关闭连接，下次请求能恢复。模拟 SIGINT 和 SIGTERM 时 SQLite 均正常关闭。
- Chrome 和 Edge 使用本机 HTTPS、模拟 QQ 和本地 TLS 邮件服务验收。覆盖重复登录、两名访客隔离、跨标签页退出、断网保稿、控制字符提示、登录错误参数清除、取消回复零请求、回复仅原作者可见和 SMTP 拒收重试。Chrome 补测了会话查询超时和响应不完整时保留原编辑框与草稿。Edge 验证了将时间临时设为下一分钟后的自动重试。自动化用例覆盖 107 条留言分批及第二批失败续发。
- 已检查 320、375、768 和桌面宽度的社交账号编辑和保存。复测过后台保存、重置、退出、跨标签页同步、项目筛选返回和院所锚点。首页轮播及画廊离屏和页面隐藏时停止申请动画帧。减少动态效果时文字透明度为 0.68 或 1。生产字体目录仅保留 ZCOOLKuHei，浏览器检查无字体 404。
- **上线前仍需联调**。当前没有审核通过的正式域名、QQ 互联凭据或真实 SMTP 环境。配置后用两个真实账号验证授权、隔离和回复，再向站长邮箱验证每天 09:00 的送达和通知标记。实体手机软键盘和 Safari 仍待实机验证。
- 清单末尾保留的产品决策包括后台编辑范围、额外的留言管理动作、ResearchArchive 是否接入、触屏端首页徽标和 Cookie 策略。此次保持现有范围，不增加删除、修改回复或向访客发信等功能。
