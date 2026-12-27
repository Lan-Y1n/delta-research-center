# 德尔塔研究中心（Delta Research Institute）跨主机移植说明

当前站点由 `src/`、`server/` 和 `shared/` 组成，入口为 `start.bat` / `start.sh`。请保留根目录的依赖清单和锁文件。`backend-blueprint/` 是独立参考。

## 一键启动

1. 安装 **Node.js ≥22.18.0**（推荐 22.18+ 的 22.x 或 24 LTS）。项目使用 TypeScript `^5.9.3` 和 Nodemailer `^11.4.0`。在目标机执行 `pnpm install --frozen-lockfile` 和 `pnpm build`，或执行 `npm install` 和 `npm run build`。保留运行时依赖。
2. **迁移已有站点**时先停服，安全转移整个 `server/data/` 目录，包括管理员记录、密钥、加密内容和已有的 `messages.sqlite`。若使用 `DELTA_VAULT_SECRET`，须另行恢复同一个值。准备好原始数据和配置后再启动。
3. **全新安装**时将 `.env.example` 复制为项目根目录的 `.env`，填写 `DELTA_ADMIN_KEY` 或通过进程环境注入。开发、预览和正式服务在缺少初始口令时都会拒绝启动。口令至少 10 个字符，最多 256 个 UTF-8 字节。已有管理员记录时不会重置口令。
4. 启用 QQ 登录、可信代理和站长邮箱汇总请参阅 [README](README.md#管理员后台安全机制)。根目录 `.env` 变更后重启。正式服务按北京时间每天 09:00 汇总新留言，每封最多 50 条。开发和 Vite 预览不调度发信。

### Windows
- 直接双击 `start.bat`，或在终端执行：
```bat
start.bat
```
- 常用参数：`start.bat --dev`（开发模式 5173 端口）、`start.bat --build`（强制重新打包后再启动）。

### Linux / macOS
```bash
chmod +x start.sh
./start.sh
```
- 常用参数：`./start.sh --dev`（开发模式）、`./start.sh --build`（强制重新打包后再启动）。
- 自定义端口与初始管理口令示例：
```bash
PORT=4173 ./start.sh
```

启动后默认访问 `http://localhost:4173`（开发模式为 `http://localhost:5173`）。

## 安全与持久化提醒

1. 首次启动会在目标主机自动创建 `server/data/`（含全新生成的 AES-256-GCM 密钥与认证文件）。**切勿将 `server/data/` 提交到 Git 仓库**，但需在目标主机做好备份。
2. 管理员初始化成功后可以移除 `DELTA_ADMIN_KEY`。旧版本若仍使用原初始口令，请先在后台「06 · 合作页与安全中心」轮换。切勿提交 `.env` 或把它复制到公开的 `dist/`。
3. 停服请使用 Ctrl+C 或 SIGTERM，等待进程退出后再备份或替换数据。用 `npm run check:vault` 和 `npm run check:messages` 可在临时目录中自检，无需访问迁移数据。
