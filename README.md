# 德尔塔研究中心 · DELTA RESEARCH INSTITUTE

个人门户采用克莱因蓝（`#002FA7`）和轨道波道主视觉。前端使用 React、TypeScript 和 Vite，管理服务使用 Node.js 内置模块。

## Windows 本地交接

在项目根目录运行。按 `Ctrl+C` 停止当前服务。

| 目的 | PowerShell 命令 | 打开地址 |
| --- | --- | --- |
| 修改源码并即时预览 | `.\start.bat --dev` | [开发首页](http://127.0.0.1:5173/) |
| 查看上次构建的版本 | `.\start.bat` 或双击脚本 | [本地预览](http://127.0.0.1:4173/) |
| 重新构建并预览 | `.\start.bat --build` | [本地预览](http://127.0.0.1:4173/) |

两个服务默认仅监听本机，共用 `server/data/`。切换服务后请重新登录后台。已在 Windows、Node.js 22.23.5、pnpm 11.25.0 环境验证。

## 快速运行

```bash
pnpm install --frozen-lockfile  # 新开发环境按锁文件安装依赖
pnpm dev          # 开发模式（含实时加密后台 API 中间件）
pnpm typecheck    # 只检查 TypeScript
pnpm build        # TypeScript 严格检查 + Vite 生产打包
pnpm start        # 从 dist 运行 Node 服务，默认 http://127.0.0.1:4173
pnpm check:vault  # 使用临时目录检查口令、存储、脱敏和项目编号
```

## 继续开发

| 要修改的内容 | 入口 |
| --- | --- |
| 路由、页面、首页各区块 | `src/App.tsx`、`src/pages/`、`src/pages/HomePage.tsx` |
| 首页轮播、背景和导航 | `src/components/DirectorDeck3D.tsx`、`WaveLaneCanvas.tsx`、`Navbar.tsx` |
| 样式、字体和图片 | `src/styles/index.css`、`tailwind.config.ts`、`public/` |
| 默认文案、课题、联系方式 | `src/data/siteDefaultData.ts`，字段定义见 `src/data/types.ts` |
| 前台数据加载与跨标签页同步 | `src/context/SiteDataContext.tsx` |
| 管理界面、内容接口、生产服务 | `src/pages/AdminVaultPage.tsx`、`server/vaultCore.mjs`、`server/adminServer.mjs` |

后台首次保存后，服务端的完整内容会覆盖默认数据。此时改动默认文案可能不会显示，请在后台修改当前内容。恢复默认数据会清空已保存的自定义内容，请先导出备份。纯静态托管可浏览前台，编辑和保存需要 Node 服务。

`dist/` 由构建生成。修改源码后重新构建即可更新双击启动的版本。`backend-blueprint/` 和 `BACKEND_DEPLOYMENT_PROMPT.md` 是独立的部署参考，当前启动脚本只运行 Vite 或 Node。

## 核心路由结构

- [院所总览](http://127.0.0.1:5173/institutes)、[科研项目](http://127.0.0.1:5173/projects)、[课题展位](http://127.0.0.1:5173/showcase)、[中心介绍](http://127.0.0.1:5173/about) 均可从导航进入。
- `/` 保留六位负责人 3D 轮播，依次展示精选项目、六大院所概览、重点课题展位和联络入口。完整的科研宪章和常见问答位于 `/about`。
- 首页展位可见时每 10 秒切换阶段，手动选择后会暂停。点击“查看完整展位”可在 `/showcase` 继续查看当前课题和阶段。标有“模拟”的吞吐量只在浏览器中波动，不会写回后台。
- `/institute/:slug`：六大主要领域主页（`physics` 物理研究院、`biology` 生物研究院、`chemistry` 化学研究院、`mathematics` 数学研究院、`philosophy` 哲学研究院、`armed-forces` 武装力量），页面下方设有直达该院负责人个人介绍页的入口
- `/leader/:id`：六位负责人独立个人介绍页
- `/project/:id`：科研项目详情页
- `/cooperation`：个人联系信息与社交媒体图标跳转页
- `/delta-vault`：隐蔽加密管理员后台（支持快捷键 `Ctrl + Shift + Alt + D` 唤起；访问常规 `/admin` 返回真实 `404`）

## 管理员后台安全机制

- [开发后台](http://127.0.0.1:5173/delta-vault) 使用已有的管理员口令。`DELTA_ADMIN_KEY` 仅在首次创建认证记录时生效。对外开放前请在「合作页与安全中心」更换初始口令。
- 备份时请妥善保存整个 `server/data/`。若自行设置了 `DELTA_VAULT_SECRET`，需要单独保管该值。完整 JSON 导出含管理员内部备忘，公开源码请使用后台的脱敏导出。
- 全新安装时，如未设置初始口令，服务使用本机引导口令 `DELTA-KLEIN-2026!`。已有认证记录时，修改环境变量不会重置口令。
- 服务端用 PBKDF2-HMAC-SHA512 验证口令，用 AES-256-GCM 加密 `server/data/site-content.enc`。公开接口 `/api/content` 会移除内部备忘。连续输错 5 次后会锁定 10 分钟。
