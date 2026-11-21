/**
 * 国产智能体社区插件包清单（构建期 + 校验共用）。
 *
 * 必须与渲染层的 `packages/web/src/lib/magpieDomestic.ts` 中 DOMESTIC_AGENTS 的
 * `pkg` 集合保持一致——那里是页面卡片的来源，这里是随包预置的来源。
 * `magpie-domestic.test.js` 会把两边交叉比对，防止改了一处忘了另一处。
 */

export const DOMESTIC_PLUGIN_PACKAGES = Object.freeze([
  "@magpie-community/opencode-workbuddy-auth",
  "@magpie-community/opencode-qoder-auth",
  "@magpie-community/opencode-trae-auth",
  "@magpie-community/opencode-minimax-auth",
  "@magpie-community/opencode-mimo-auth",
  "@magpie-community/opencode-zcode-auth",
]);
