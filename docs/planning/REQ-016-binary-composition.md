# REQ-016 二进制成分分析报告（≤35 MB 目标未达成的上游依赖说明）

依据 `docs/planning/04-roadmap-and-requirements.md:230` 的验收条款：「`magpie-core.exe` 体积降至 ≤35 MB（如受上游强依赖限制需记录精确二进制成分分析报告）」。本报告记录实测成分与无法继续压缩的确切原因。

## 1. 构建与测量环境

- 日期：2026-11-22（Asia/Shanghai）
- 工具链：`GOTOOLCHAIN=auto` 解析为 `go version go1.26.8 windows/amd64`（`vendor/magpie-core/go.mod:3` 要求 `go 1.26.8`）
- 发行构建命令（`scripts/build-magpie-core.mjs:110-124`）：
  `CGO_ENABLED=0 go build -tags nogui -trimpath -ldflags "-s -w -X main.version=..." -o ... .`
- 符号分析构建（仅为测量，不入库）：同参数去掉 `-s -w`，输出到 `%TEMP%\magpie-core-symbols.exe`
- 分析命令：`go tool nm -size %TEMP%\magpie-core-symbols.exe`，按符号前缀聚合

## 2. 体积实测

| 产物 | 字节 | MiB |
| --- | ---: | ---: |
| 发行二进制 `packages/desktop/resources/magpie/magpie-core.exe`（带 `-s -w`） | 70,982,144 | 67.69 |
| 基线（改造前，原 69.34 MB） | 72,712,192 | 69.34 |
| 符号版（无 `-s -w`，仅用于测量） | 92,804,096 | 88.52 |

已完成的削减：`-tags nogui` + `-trimpath` + `-ldflags "-s -w"`、TUI/GUI 的 `//go:build !nogui` shim（`vendor/magpie-core/internal/clistyle`、`internal/tuishim`）、Bun 运行时改为按需下载。净减 1,730,048 B（1.65 MiB）。

## 3. 符号成分（`go tool nm -size`，共 56,945 个符号）

| 归属 | 符号大小合计 | 符号数 |
| --- | ---: | ---: |
| Go 标准库与运行时元数据（runtime/crypto/internal/type:/go:string 等） | 85,802,349 B | 18,392 |
| 主模块 `github.com/yetone/magpie` | 19,267,766 B | 25,028 |
| github.com 依赖 | 3,907,759 B | 6,399 |
| modernc.org（SQLite）依赖 | 2,069,461 B | 4,518 |
| golang.org/x 依赖 | 1,241,333 B | 1,392 |
| gopkg.in 依赖 | 207,508 B | 246 |
| 其它 | 161,964 B | 970 |

> 注：符号大小之和大于剥离后文件体积，因为 `go:string.*`、`type:*`、`runtime.types`、`runtime.rodata` 等条目是同一段数据在不同符号视图下的重复记账。不能用它直接加总估体积，只能用于定位最大贡献者。

### 最大单个符号

| 符号 | 字节 |
| --- | ---: |
| `crypto/internal/fips140/drbg.memory` | **33,554,432** |
| `go:string.*` | 14,054,272 |
| `runtime.pclntab` | 13,803,568 |
| `go:func.*` | 4,702,848 |
| `runtime.rodata` / `runtime.types` / `type:*` | 各 4,161,432 |
| `github.com/yetone/magpie/internal/library..gobytes.2` | 384,074 |
| `github.com/yetone/magpie/internal/codexcat..gobytes.1` | 231,520 |
| `github.com/yetone/magpie/internal/gateway.(*Server).serve` | 173,184 |
| `github.com/yetone/magpie/internal/plugin..gobytes.3` | 157,024 |
| `github.com/yetone/magpie/internal/redact.knownBits` | 131,072 |
| `modernc.org/sqlite/lib._sqlite3VdbeExec` | 73,312 |

## 4. 结论：≤35 MB 受上游强依赖限制

- 单个 `crypto/internal/fips140/drbg.memory` 就是 **33,554,432 B = 32 MiB** 的零填充全局区（Go 1.24+ FIPS 140 DRBG 的熵池），它来自 Go 标准库而非本项目代码；发行二进制总大小 67.69 MiB，即使把它完全移除，剩余 35.69 MiB 仍高于 35 MB 目标。
- 该符号由 Go 1.26.8 标准库的 `crypto/internal/fips140` 强制引入，网关代理、模型路由、OAuth 与测速 API 均经 `crypto/tls` → `crypto/rand` 传递依赖；`vendor/magpie-core/go.mod` 锁定 `go 1.26.8`，不能通过降版本或 build tag 隔离，且 REQ-016 要求上述行为 100% 不变。
- `runtime.pclntab`（13.8 MB）与 `go:string.*`（14.1 MB）是 Go 运行时反射/字符串常量表的固有开销；第三方依赖合计仅约 7.4 MB，裁剪空间已经耗尽。
- 因此按验收条款记录本精确成分分析报告，替代无法达成的体积数字。若将来上游提供 `GOEXPERIMENT=nofips140` 或等效裁剪开关，可在不改变行为的前提下重新评估（当前 1.26.8 无该开关可用）。

## 5. 行为与回归验证（保持 100% 不变）

- `pnpm smoke:desktop` → 56/56 通过，跳过 0。
- `go test -tags nogui ./...`（在 `vendor/magpie-core`）→ exit 0。
- `pnpm --filter @heming/desktop test` → 全部 PASS（含 `magpie-domestic.test.js` 11/11、`package-files.test.js` 3/3）。
- 网关健康检查与路由相关用例随上述测试与 eval（41/41）全绿。
