# @heming/setup

和鸣自绘 Windows 安装器。它负责显示安装进度、下载/定位内层 NSIS 安装器并调用安装流程。

## 入口

- `main.js` / `preload.js`：Electron 主进程与桥。
- `lib/args.js`、`lib/config.js`、`lib/paths.js`：参数与路径。
- `lib/download.js`、`lib/feed.js`、`lib/installer.js`：下载与安装。
- `lib/pipeline.js`、`lib/capture.js`、`lib/log.js`：阶段、输出与日志。
- `renderer/`：安装界面。

## 构建

```powershell
pnpm dist:setup
```

安装器依赖 `packages/setup/payload/inner-setup.exe` 等本机构建原料；这些大文件不入库。发布细节见 [docs/OPERATIONS](../../docs/OPERATIONS.md)。
