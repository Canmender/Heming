# 进度记录

## 2026-11-25 会话 1
- 读取 `docs/HANDOFF.md` / `docs/INDEX.md` / 根 `task_plan.md`，确定按 HANDOFF §5 P0-2 推进。
- 盘点 CLI 跨包导入：57 处 web + 1 处 desktop；确认 4 类模块在 core 已有真源。
- 建立本计划目录（不覆盖 11/20 遗留的团队协作调研计划）。
- 实施：23 个 CLI 文件改导入、新建 `hostRuntime.ts` 与 `dependencyBoundary.test.ts`。
- 验证：CLI typecheck 通过、CLI 24 文件/586 测试全过、全仓 `pnpm typecheck` 8 工程通过；守卫 RED 复核失败后恢复；web changelog 22/22、desktop version-sync + changelog-sync 10/10。
- 发版：bump d.416.4.199.15，写 CHANGELOG / RELEASE-NOTES，重跑 `node scripts/build-changelog.mjs`，同步 HANDOFF。

## 2026-11-25 会话 2（打包）
- 先 `node scripts/release.mjs --dry-run --desktop` 核对十步计划；实际执行 `node scripts/release.mjs --desktop --allow-dirty`（工作树有 316 项未提交改动，其中 275 项为非本任务的 docs 删除）。
- 结果：exit 0；预检/构建/7 包逐包测试/CHANGELOG 校验/生成日志模块/打包 6 步 OK，部署与发布按默认跳过；桌面桥冒烟 56/56。
- 产物：`packages/desktop/release/r1/和鸣 Setup d.416.4.199.15.exe`（281.4MB）、`.blockmap`、`latest.yml`、`win-unpacked/`；脚本已核 sha512/size 与本地 latest.yml 一致、103 个内嵌 js 含版本串且与 web-dist 同名。
- 打包后重跑 `pnpm --filter @heming/web build`，把 `packages/web/dist` 恢复成云端同源口径（打包步骤会注入 `http://47.92.39.184`）；安装包内的 desktop 产物不受影响。
- 完整日志：`.heming-cli-boundary/packaging.log`。未部署、未发布更新源、未提交 Git。
