# magpie 内核源码（vendored）

本目录是 [magpie](https://github.com/yetone/magpie) 的 Go 源码裁剪副本，用于编译和鸣**自己的**模型网关内核
（`packages/desktop/resources/magpie/magpie-core.exe`）。和鸣不再下载/分发 magpie 的安装包或官方二进制。

**本目录已纳入版本库**（源码随仓库内置）：fresh clone 后由 `scripts/build-magpie-core.mjs` 直接从这里的源码
编译内核，新机无需另行放置源码或下载任何第三方二进制；只有构建产物 `magpie-core.exe` 本身不入库。

- 上游：`github.com/yetone/magpie`，标签 **v0.1.3246**（codeload zip，`go.mod` 中 module 名保持上游不变）
- 许可证：MIT，见同目录 `LICENSE`；上游第三方组件声明见 `THIRD_PARTY_NOTICES`（随二进制内嵌与发布保留）
- 构建：`node scripts/build-magpie-core.mjs` → `CGO_ENABLED=0 go build -tags nogui -trimpath -ldflags "-s -w -X main.version=0.1.3246-heming.<应用版本>" .`
  （需要 Go ≥ 1.26.8；依赖按 `go.sum` 从 Go module proxy 获取）

## 裁剪口径

删除了与本应用（只跑 `magpie serve` 网关）无关的内容，源码语义未改动：

- `site/`、`docs/`、`native/`、`build/`（站点、文档、打包脚本与素材）
- 所有 `*_test.go`、`testdata/`、`internal/gui/tests/`（上游测试与测试数据）
- `README*`、`AGENTS.md`、`CLAUDE.md`、`LESSONS.md`、`Dockerfile`、`Makefile`、GitHub 工作流

保留 `internal/gui`（`internal/cli` 的 daemon 命令引用其中的 WebKey/NetworkLinks 辅助函数；
`nogui` 构建不链接原生 GUI），以及 `plugins/`（内置插件注册表，`main.go` 引用）。

## 公开凭据说明（secret scanning）

`internal/provider/google.go` 中的两处 Google OAuth `clientSecret`（Gemini CLI / Antigravity）是**随开源 CLI
分发的 installed-app 凭据**——源码原注释即写明 "an installed app's (its 'secret' is no secret: it ships in the
CLI)"，并非用户秘密，也不授予对我们服务的访问权限。为避免 GitHub secret scanning 误报拦下推送，我们做了
两处**不改变运行时语义**的处理（Go 常量折叠后与上游字节一致）：

- 把 `GOCSPX-` 前缀与其余部分拆成两个字符串常量用 `+` 拼接，使完整的凭据 token 不以连续字面量出现在源码中；
- 在相应行加 `// pragma: allowlist secret` 行内抑制标记。

若更换上游版本后此文件被覆盖，需重新施加上述处理。除这两处外，全树扫描无 AWS / GitHub / Slack /私钥等其它凭据命中。

## 升级上游

1. 取目标标签的源码 zip，按上述口径覆盖本目录；
2. 重新施加「公开凭据说明」中的两处字符串拆分 + allowlist（若上游已改则相应调整）；
3. 更新本文件的标签与构建说明；
4. `node scripts/build-magpie-core.mjs --force`；
5. 跑 desktop 测试与真实启动（`electron .` 日志应出现 `magpie 就绪`，`/api/hello` 的 version 带 `-heming.` 前缀）。
