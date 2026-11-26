/**
 * 悬浮件统一出口：两个面板、两个边缘球，以及它们背后的纯函数。
 * 外层（App 或 v2 画桌）只从这里取，不从子文件深处 import。
 */
export { FloatingTeamBoard, TeamBoardOrb } from "./FloatingTeamBoard.js";
export { FloatingDialoguePanel, DialogueOrb } from "./FloatingDialoguePanel.js";
export { useFloatDrag, clampOffsetToViewport } from "./useFloatDrag.js";
export type { FloatKind, FloatPoint, FloatDragResult } from "./useFloatDrag.js";
export {
  runDialogueIntent,
  executeFloatIntent,
  nextCardPosition,
  pickSplitRepo,
} from "./runDialogueIntent.js";
export type { FloatIntentDeps, FloatIntentStore } from "./runDialogueIntent.js";

export {
  blueprintWeeklyMarkdown,
  BLUEPRINT_REPORT_MAX_ITEMS,
  BLUEPRINT_REPORT_DEFAULT_DAYS,
} from "../../lib/floats/report.js";
export type {
  BlueprintWeeklyInput,
  BlueprintWeeklyMember,
} from "../../lib/floats/report.js";

export {
  parseIntent,
  blueprintDiagnosis,
  findNodeByQuery,
  findWireEndpoints,
  resolveNudgeTargets,
  cleanQuery,
  normalizeQuery,
  FLOAT_INTENT_UNKNOWN,
} from "../../lib/floats/intents.js";
export type {
  BlueprintDiagnosisInput,
  FloatIntent,
} from "../../lib/floats/intents.js";
