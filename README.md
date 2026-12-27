# 德尔塔研究中心 · DELTA RESEARCH INSTITUTE

个人门户采用克莱因蓝（`#002FA7`）和轨道波道主视觉。前端使用 React、TypeScript 和 Vite，管理和留言服务运行在 `server/`。QQ 访客与后台管理员使用独立的身份和会话。

## 启动前准备

1. 安装 **Node.js ≥22.18.0**（推荐 22.18+ 的 22.x 或 24 LTS）。项目使用 TypeScript `^5.9.3`，`erasableSyntaxOnly` 需要 [TypeScript 5.8 或更新版本](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-8.html#the---erasablesyntaxonly-option)。使用本项目依赖中的编译器。
2. 首次运行开发、预览或正式服务前，将项目根目录 `.env.example` 复制为 `.env` 并填写 `DELTA_ADMIN_KEY`。已有 `.env` 时只合并缺少的项。全新环境没有有效口令会拒绝启动，本地也一样。口令至少 10 个字符，最多 256 个 UTF-8 字节。已有认证记录继续使用原来的口令。单独构建和隔离自检无需配置真实口令。
3. 使用 `pnpm install --frozen-lockfile` 安装依赖。也可使用 `npm install`，下列脚本的 npm 用法为 `npm run <脚本名>`。更新代码或迁移机器后请重新安装依赖并构建。即使已带 `dist/`，邮件发送仍需运行时依赖。

## Windows 本地交接

在项目根目录运行。按 `Ctrl+C` 停止当前服务。

| 目的 | PowerShell 命令 | 打开地址 |
| --- | --- | --- |
| 修改源码并即时预览 | `.\start.bat --dev` | [开发首页](http://127.0.0.1:5173/) |
| 查看上次构建的版本 | `.\start.bat` 或双击脚本 | [本地预览](http://127.0.0.1:4173/) |
| 重新构建并预览 | `.\start.bat --build` | [本地预览](http://127.0.0.1:4173/) |

两个服务默认仅监听本机，共用 `server/data/`。切换服务后请重新登录后台。已在 Windows、Node.js 22.23.5 上验证。

## 快速运行

```bash
pnpm install --frozen-lockfile  # 新开发环境按锁文件安装依赖
pnpm dev          # 开发模式（含实时加密后台 API 中间件）
pnpm typecheck    # 只检查 TypeScript
pnpm build        # TypeScript 严格检查 + Vite 生产打包
pnpm start        # 从 dist 运行 Node 服务，默认 http://127.0.0.1:4173
pnpm check:vault  # 使用临时目录检查口令、存储、脱敏和项目编号
pnpm check:messages  # 临时数据库、模拟 QQ 和邮件发送，无需真实凭据
```

## 继续开发

| 要修改的内容 | 入口 |
| --- | --- |
| 路由、页面、首页各区块 | `src/App.tsx`、`src/pages/`、`src/pages/HomePage.tsx` |
| 首页轮播、背景和导航 | `src/components/DirectorDeck3D.tsx`、`src/components/WaveLaneCanvas.tsx`、`src/components/Navbar.tsx` |
| 样式、字体和图片 | `src/styles/index.css`、`tailwind.config.ts`、`public/` |
| 默认文案、课题、联系方式 | `src/data/siteDefaultData.ts`，字段定义见 `src/data/types.ts` |
| 前台数据加载与跨标签页同步 | `src/context/SiteDataContext.tsx` |
| 管理界面、内容接口、生产服务 | `src/pages/AdminVaultPage.tsx`、`server/vaultCore.mjs`、`server/adminServer.mjs` |
| QQ 登录、私密留言、站长回复、邮件汇总 | `src/components/messages/`、`shared/messages.ts`、`server/messages/`、`server/sendMessageDigest.mjs` |

后台首次保存后，服务端的完整内容会覆盖默认数据。此时改动默认文案可能不会显示，请在后台修改当前内容。恢复默认数据会清空已保存的自定义内容，请先导出备份。纯静态托管可浏览前台，编辑和保存需要 Node 服务。

`dist/` 由构建生成。修改源码后重新构建即可更新双击启动的版本。`backend-blueprint/` 和 `BACKEND_DEPLOYMENT_PROMPT.md` 是独立的部署参考，当前启动脚本只运行 Vite 或 Node。

## 核心路由结构

- [院所总览](http://127.0.0.1:5173/institutes)、[科研项目](http://127.0.0.1:5173/projects)、[课题展位](http://127.0.0.1:5173/showcase)、[中心介绍](http://127.0.0.1:5173/about) 均可从导航进入。
- `/` 保留六位负责人 3D 轮播，依次展示精选项目、六大院所概览、重点课题展位和联络入口。完整的科研宪章和常见问答位于 `/about`。
- 首页展位可见时每 10 秒切换阶段，手动选择后会暂停。点击“查看完整展位”可在 `/showcase` 继续查看当前课题和阶段。标有“模拟”的吞吐量只在浏览器中波动，不会写回后台。
- `/institute/:slug`：六大主要领域主页（`physics` 物理研究院、`biology` 生物研究院、`chemistry` 化学研究院、`mathematics` 数学研究院、`philosophy` 哲学研究院、`armed-forces` 武装力量），页面下方设有直达该院负责人个人介绍页的入口
- `/leader/:id`：六位负责人独立个人介绍页
- `/project/:id`：科研项目详情页
- `/cooperation`：个人联系信息、社交媒体主页和[私密留言](http://127.0.0.1:4173/cooperation#messages)
- `/delta-vault`：隐蔽加密管理员后台（支持快捷键 `Ctrl + Shift + Alt + D` 唤起；访问常规 `/admin` 返回真实 `404`）

## 管理员后台安全机制

- [开发后台](http://127.0.0.1:5173/delta-vault) 的「06 · 合作页与安全中心」可修改社交平台、展示名称、账号、链接和管理员口令。
- 备份时请妥善保存整个 `server/data/`。若自行设置了 `DELTA_VAULT_SECRET`，需要单独保管该值。完整 JSON 导出含管理员内部备忘，公开源码请使用后台的脱敏导出。
- 全新安装通过 `DELTA_ADMIN_KEY` 初始化管理员。第一次成功启动后可以从环境中移除该项。轮换口令只通过后台操作，重新设置环境变量不会改写现有管理员记录。旧版本升级后如仍使用原初始口令，请在开放访问前轮换。
- 服务端用 PBKDF2-HMAC-SHA512 验证口令，用 AES-256-GCM 加密 `server/data/site-content.enc`。公开接口 `/api/content` 会移除内部备忘。相同客户端 IP 连续输错 5 次后锁定 10 分钟。
- 默认取 TCP 对端地址，忽略 `X-Forwarded-For`。只在受控反向代理后配置 `DELTA_TRUSTED_PROXIES`，用英文逗号分隔具体 IP，不填网段或通配符。代理应覆盖外部传入的转发头或追加实际对端，限制外部直接访问源站。服务从右至左跳过受信代理，取第一个不受信地址。参见 [MDN 的代理信任说明](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Forwarded-For#selecting_an_ip_address)。

## QQ 私密留言部署

使用 **Node.js 22.18+（22.x）或 24 LTS**，在根目录执行 `pnpm install --frozen-lockfile`、`pnpm build`、`pnpm start`。使用 npm 时依次执行 `npm install`、`npm run build`、`npm run start`。服务端直接运行[可擦除类型的 TypeScript](https://nodejs.org/docs/latest-v22.x/api/typescript.html)，使用 [Node 内置 SQLite](https://nodejs.org/api/sqlite.html) 和 Nodemailer `^11.4.0`。Node 22 可能输出 SQLite 实验性提示。部署时保留 `server/`、`shared/`、`dist/` 和运行时依赖。沿用单机 Node 服务，无需安装 Payload 或 PostgreSQL。

### 申请与配置

1. 将正式 HTTPS 域名的前台和 `/api/*` 反向代理到同一 Node 服务。公网部署前请更换管理员初始口令，设置 `NODE_ENV=production`，禁止代理缓存接口响应，并避免在访问日志记录 OAuth 回调查询参数。
2. 在 [QQ 互联](https://connect.qq.com/)完成开发者认证，按[创建网站应用](https://wiki.connect.qq.com/__trashed-2/)的要求填写域名和备案等资料，申请 QQ 登录及 `get_user_info` 权限。回调填写 `https://你的正式域名/api/qq/callback`，与配置中的协议、域名、路径逐字一致，末尾不加斜杠、参数或锚点。不要填 `localhost`、端口号或联络页。参阅[回调地址规范](https://wiki.connect.qq.com/回调地址常见问题及修改方法/)。
3. 复制根目录 `.env.example` 为 `.env`（已有文件时合并新增变量）。包含 `#` 或空格的值请用引号包住。也可由进程环境直接注入，同名系统环境变量优先。不要用 `VITE_` 前缀，也不要提交真实值。修改后重启 Node。未填 QQ 配置时联络页保留邮箱和社交入口，QQ 登录暂不可用。

| 变量 | 填写方式 |
| --- | --- |
| `QQ_APP_ID`、`QQ_APP_KEY` | QQ 互联网站应用的 AppID 和 AppKey |
| `QQ_CALLBACK_URL` | 已登记的完整 HTTPS 回调地址 |
| `SMTP_HOST`、`SMTP_PORT` | 服务商 SMTP 主机、端口。465 使用隐式 TLS，其余端口要求 STARTTLS，常用 587。[传输配置说明](https://nodemailer.com/smtp) |
| `SMTP_USER`、`SMTP_PASS` | SMTP 登录账号及密码或服务商签发的授权码 |
| `SMTP_FROM` | 可选。默认使用 `SMTP_USER`，若账号不是邮箱需指定服务商允许的发件地址。支持单个邮箱或[带显示名的地址](https://nodemailer.com/message/addresses)，如 `德尔塔研究中心 <site@example.test>` |
| `SITE_OWNER_EMAIL` | 单个站长收件邮箱，独立于前台公布的联系方式 |
| `MESSAGE_DIGEST_TIME` | 每天的执行时刻，24 小时制 `HH:mm`，默认北京时间 `09:00`，不受服务器时区影响 |

### 运行与验收

- 正式服务 `pnpm start`、`start.bat` 或 `start.sh` 常驻运行时负责调度，开发和 Vite 预览仅提供接口。使用一个生产进程，无需另设 cron。未配置 SMTP 时仍可留言和站内回复，待通知记录保留。停机错过发送时刻时，下一次运行会汇总积压留言。
- 使用两个测试 QQ 账号访问 `/cooperation#messages`。[授权码流程](https://wiki.connect.qq.com/使用authorization_code获取access_token/)完成后，服务端校验 [OpenID](https://wiki.connect.qq.com/获取用户openid_oauth2-0/) 并读取[昵称和头像](https://wiki.connect.qq.com/get_user_info/)。首次登录自动注册，同一 OpenID 再次登录更新资料。访客会话有效期为 24 小时，退出或服务重启后需要重新登录。登录图标使用[腾讯提供的标准标识](https://wiki.connect.qq.com/移动应用接入流程（改）test/)。
- 登录后提交 1 至 1000 字的纯文本留言。在 `/delta-vault` 的「07 · 访客留言」查看“未通知”状态。点击「回复留言」并发送，回复立即保存，每条留言可回复一次。原作者在联络页刷新列表即可查看，其他访客不可见。回复不发送访客邮件。
- 确认收件地址后，可在项目根目录执行 `pnpm digest:messages` **立即发送真实汇总邮件**。无新留言时跳过。有留言时每封最多 50 条，包含留言编号、昵称、北京时间与正文。每批经 SMTP 接受后立即标记，某批失败则停止，已成功批次保留标记。下次仅发送未确认的记录，包括发送期间新增的留言。SMTP 接受与数据库落盘之间若发生进程崩溃，重试可能重复投递。异常退出的任务锁最多保留 10 分钟。
- 本地没有域名或账号时，使用 `pnpm check:messages` 验证授权回调、账户隔离、留言和回复、调度与重试。测试使用临时数据和模拟外部服务，不会联系真实用户。

### 数据与接口

`server/data/messages.sqlite` 在首次使用时建表。`qq_users.openid` 唯一，`messages.user_id` 关联访客。`notified_at` 为空代表未通知，`reply` 和 `replied_at` 保存回复及时间。昵称、头像地址、留言和回复使用现有服务的密钥加密。OpenID、记录编号、关联及时间为数据库内部字段。停服后备份整个 `server/data/` 和单独保管的密钥，勿公开数据库。恢复网站默认内容不会清除留言。留言不进入公开内容接口、浏览器站点内容缓存或网站 JSON 导出。

| 接口 | 用途 |
| --- | --- |
| `GET /api/qq/login`、`GET /api/qq/callback` | 发起授权、验证一次性 state 并完成登录 |
| `GET /api/qq/session`、`POST /api/qq/logout` | 获取访客登录态、退出 |
| `GET /api/messages`、`POST /api/messages` | 读取本人留言、提交 `{"content":"留言正文"}` |
| `GET /api/vault/messages`、`PUT /api/vault/messages/:id/reply` | 管理员读取收件箱、提交 `{"reply":"回复正文"}` |

读写留言均校验相应会话。提交、退出、回复需携带对应会话的 `X-Delta-CSRF`，访客与管理员令牌不可互换。列表每页 20 条，返回 `nextBefore` 时用 `?before=编号` 读取更早记录。

QQ 登录发起按 IP 限制为每分钟 12 次。每名访客每分钟最多提交 5 条留言，每小时最多 30 条。超额返回 HTTP 429，`Retry-After` 为等待秒数。限制按单个服务进程计算。站长回复成功和留言服务异常记入审计日志，日志中不写入留言正文、回复内容或凭据。
