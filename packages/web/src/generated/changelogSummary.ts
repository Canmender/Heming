// 本文件由 `node scripts/build-changelog.mjs` 从 CHANGELOG.md + docs/RELEASE-NOTES.md 生成，请勿手改。
// 只含首屏摘要；完整历史在 generated/changelog.ts / generated/releaseNotes.ts（按需加载）。

export interface UserUpdateSummary {
  version: string;
  date: string;
  title: string;
}

/** CHANGELOG 的最新版本号（构建期快照，等于当前应用版本）。 */
export const CURRENT_CHANGELOG_VERSION: string = "d.418.4.202.15";

/** 最近 20 个版本的用户视角摘要（用户版说明标题优先，不含 bullets/paragraphs）。 */
export const LATEST_USER_UPDATES: UserUpdateSummary[] = [
  {
    "version": "d.418.4.202.15",
    "date": "2026-11-28",
    "title": "胶囊更顺手，便签真的能贴上去"
  },
  {
    "version": "d.418.4.201.15",
    "date": "2026-11-28",
    "title": "文档和入口更清楚了"
  },
  {
    "version": "d.418.4.200.15",
    "date": "2026-11-26",
    "title": "登录变成一次插线入桌"
  },
  {
    "version": "d.417.4.200.15",
    "date": "2026-11-26",
    "title": "按审计文档全量修复开箱、开屏、主界面与工作区"
  },
  {
    "version": "d.417.4.199.15",
    "date": "2026-11-26",
    "title": "2.0 协同主链落地：服务端协议、组织引擎与外部交付"
  },
  {
    "version": "d.416.4.199.15",
    "date": "2026-11-25",
    "title": "CLI 宿主边界收敛：跨包导入收进单一接缝"
  },
  {
    "version": "d.416.4.198.15",
    "date": "2026-11-25",
    "title": "开屏改用工作台那支 1080p 动画"
  },
  {
    "version": "d.416.4.198.14",
    "date": "2026-11-25",
    "title": "四路并行施工合流：视觉 3.0、主画布融合、引擎下沉与开屏恢复全长度"
  },
  {
    "version": "d.415.4.198.14",
    "date": "2026-11-25",
    "title": "视觉美术升级收尾与并行线功能入库"
  },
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
    "title": "正则回溯防护与知识库去重修复"
  },
  {
    "version": "d.412.4.196.14",
    "date": "2026-11-21",
    "title": "中断请求与记忆去重修复"
  },
  {
    "version": "d.412.4.195.14",
    "date": "2026-11-21",
    "title": "导出文件名不再误拒合法名字"
  },
  {
    "version": "d.412.4.194.14",
    "date": "2026-11-21",
    "title": "日记格式歧义与知识库日期口径修复"
  },
  {
    "version": "d.412.4.193.14",
    "date": "2026-11-21",
    "title": "摘要提示词码点边界与服务启动报错修复"
  },
  {
    "version": "d.412.4.192.14",
    "date": "2026-11-21",
    "title": "网页实体解码落单代理修复"
  },
  {
    "version": "d.412.4.191.14",
    "date": "2026-11-21",
    "title": "工具结果回灌码点边界修复"
  },
  {
    "version": "d.412.4.190.14",
    "date": "2026-11-21",
    "title": "提示词截断码点边界修复"
  }
];
