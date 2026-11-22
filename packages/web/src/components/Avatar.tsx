import { useState } from "react";

export interface AvatarUser {
  displayName: string;
  avatar?: string;
}

/** 彩色首字母头像的色板：亮/暗两套由 index.css 的 --avatar-1..6 提供。 */
const AVATAR_COLORS = [
  "var(--avatar-1)",
  "var(--avatar-2)",
  "var(--avatar-3)",
  "var(--avatar-4)",
  "var(--avatar-5)",
  "var(--avatar-6)",
];

/** 同一名字永远落到同一色号：模型页、用量页、链路页共用一套映射。 */
export function avatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length]!;
}

/**
 * 圆形头像（全站统一）：
 * - `variant="neutral"`（默认，传 `user`）：有 avatar → 圆形 <img>（object-cover），
 *   加载失败（onError）回退首字；无 avatar → 浅灰圆底首字。
 * - `variant="color"`（传 `name`）：模型 / Agent / 账号的首字母头像，背景走
 *   `--avatar-1..6`，前景走 `text-avatar-on`（亮色白字 / 暗色深字）。这不是
 *   `text-accent-on`：头像底色不随用户主题色变化，前景也不该跟着翻色。
 *   暗色 --avatar-* 是亮色，白字只有 1.6–3.2:1，禁止在这里改回 `text-white`。
 *
 * 合并自旧的 `components/model/Avatar.tsx` 与 ModelTraceView / ModelUsageView
 * 里各自的本地副本；`model/Avatar.tsx` 现在只是本文件的兼容再导出。
 */
export function Avatar({
  user,
  name,
  variant,
  size = 28,
  className = "",
  title,
}: {
  user?: AvatarUser;
  name?: string;
  variant?: "neutral" | "color";
  /** 15/22 用于会话标签与聊天气泡；24 用于链路节点；26+ 用于常规卡片。 */
  size?: 15 | 22 | 24 | 26 | 28 | 29 | 32 | 38 | 40;
  className?: string;
  title?: string;
}) {
  // Hook 必须无条件调用：放在 color 分支之后会让同一个组件在不同 props 下
  // 调用不同数量的 hook，React 会直接报错（Rules of Hooks）。
  const [failed, setFailed] = useState(false);
  const mode = variant ?? (user ? "neutral" : "color");

  if (mode === "color") {
    const label = (name ?? user?.displayName ?? "?").trim() || "?";
    return (
      <span
        aria-hidden="true"
        title={title}
        className={`flex shrink-0 items-center justify-center rounded-full font-semibold text-avatar-on ${className}`}
        style={{
          width: size,
          height: size,
          fontSize: size >= 28 ? 13 : 12,
          backgroundColor: avatarColor(label),
        }}
      >
        {label.slice(0, 1).toUpperCase()}
      </span>
    );
  }

  const u = user ?? { displayName: name ?? "?" };
  const initial = u.displayName.trim().charAt(0) || "?";
  const fontSize = size >= 38 ? 15 : size >= 32 ? 14 : size >= 26 ? 12 : 11;

  if (u.avatar && !failed) {
    return (
      <img
        src={u.avatar}
        alt=""
        style={{ width: size, height: size }}
        className={`shrink-0 rounded-full object-cover ${className}`}
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <span
      style={{ width: size, height: size, fontSize }}
      className={`flex shrink-0 items-center justify-center rounded-full bg-subtle-4 font-medium text-body ${className}`}
    >
      {initial}
    </span>
  );
}
