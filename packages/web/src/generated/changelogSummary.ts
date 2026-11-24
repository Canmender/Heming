// 本文件由 `node scripts/build-changelog.mjs` 从 CHANGELOG.md + docs/RELEASE-NOTES.md 生成，请勿手改。
// 只含首屏摘要；完整历史在 generated/changelog.ts / generated/releaseNotes.ts（按需加载）。

export interface UserUpdateSummary {
  version: string;
  date: string;
  title: string;
}

/** CHANGELOG 的最新版本号（构建期快照，等于当前应用版本）。 */
export const CURRENT_CHANGELOG_VERSION: string = "d.414.4.198.14";

/** 最近 20 个版本的用户视角摘要（用户版说明标题优先，不含 bullets/paragraphs）。 */
export const LATEST_USER_UPDATES: UserUpdateSummary[] = [
  {
    "version": "d.414.4.198.14",
    "date": "2026-11-24",
    "title": "视觉美术升级：Editorial Ink 2.5 全站落地"
  },
  {
    "version": "d.413.4.198.14",
    "date": "2026-11-22",
    "title": "本体功能、性能与安全修复累积"
  },
  {
    "version": "d.413.4.197.14",
    "date": "2026-11-21",
    "title": "团队页只留三个页签"
  },
  {
    "version": "d.412.4.197.14",
    "date": "2026-11-21",
    "title": "恶意正则拖不死程序，知识库不再重复"
  },
  {
    "version": "d.412.4.196.14",
    "date": "2026-11-21",
    "title": "中断不再误发请求，重复记忆留最新"
  },
  {
    "version": "d.412.4.195.14",
    "date": "2026-11-21",
    "title": "名字带两个点的导出不再失败"
  },
  {
    "version": "d.412.4.194.14",
    "date": "2026-11-21",
    "title": "日记日期不再写错，知识库按你本地的当天记日期"
  },
  {
    "version": "d.412.4.193.14",
    "date": "2026-11-21",
    "title": "摘要里的 emoji 不再变乱码，启动失败有清楚提示"
  },
  {
    "version": "d.412.4.192.14",
    "date": "2026-11-21",
    "title": "网页里的畸形字符不再变成乱码"
  },
  {
    "version": "d.412.4.191.14",
    "date": "2026-11-21",
    "title": "工具结果与技能说明不再变乱码"
  },
  {
    "version": "d.412.4.190.14",
    "date": "2026-11-21",
    "title": "emoji 目标/规则不再变乱码"
  },
  {
    "version": "d.412.4.189.14",
    "date": "2026-11-21",
    "title": "流式输出与资源订阅更稳"
  },
  {
    "version": "d.412.4.188.14",
    "date": "2026-11-21",
    "title": "命令行可把回答直接存成文件"
  },
  {
    "version": "d.412.4.187.14",
    "date": "2026-11-21",
    "title": "长思考过程的流式显示更省资源"
  },
  {
    "version": "d.412.4.186.14",
    "date": "2026-11-21",
    "title": "搜索结果不串词，知识库日期按本地算"
  },
  {
    "version": "d.412.4.185.14",
    "date": "2026-11-21",
    "title": "并行派活不串台，升级后老消息仍解得开"
  },
  {
    "version": "d.412.4.184.14",
    "date": "2026-11-21",
    "title": "知识库同步不再挤掉记忆，守卫钩子真正生效"
  },
  {
    "version": "d.412.4.183.14",
    "date": "2026-11-21",
    "title": "手机识别、命令目录与图表更准"
  },
  {
    "version": "d.412.4.182.14",
    "date": "2026-11-21",
    "title": "流式回复不再超时丢答案，重试与记忆更稳"
  },
  {
    "version": "d.412.4.181.14",
    "date": "2026-11-21",
    "title": "记忆不写串，并行两队不再互相串台"
  }
];
