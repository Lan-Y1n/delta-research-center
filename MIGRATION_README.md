# 德尔塔研究中心（Delta Research Institute）跨主机移植说明

本压缩包已包含完整前端源码、已构建的生产产物（`dist/`）、零依赖加密服务端（`server/`）、一键启动脚本（`start.bat` / `start.sh`）以及后端部署蓝图（`backend-blueprint/`）。

## 一键启动（推荐，只需目标主机装有 Node.js >= 18）

压缩包已内置最新 `dist/`，且 `server/adminServer.mjs` 为零第三方依赖实现，解压后无需 `pnpm install` 即可直接一键启动：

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
PORT=4173 DELTA_ADMIN_KEY="请替换为你的强口令" ./start.sh
```

启动后默认访问 `http://localhost:4173`（开发模式为 `http://localhost:5173`）。

## 安全与持久化提醒

1. 首次启动会在目标主机自动创建 `server/data/`（含全新生成的 AES-256-GCM 密钥与认证文件）。**切勿将 `server/data/` 提交到 Git 仓库**，但需在目标主机做好备份。
2. 强烈建议首次启动时通过环境变量 `DELTA_ADMIN_KEY` 指定高强度口令，或首次登录后立即在后台轮换口令。