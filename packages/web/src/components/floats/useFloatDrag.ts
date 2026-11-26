/**
 * 悬浮面板的拖拽与视口夹取（看板与对话板共用）。
 *
 * 只做三件事：
 * 1. 抓住顶部 32px 的抓取条（或整条标题栏）时进入拖动；
 * 2. 拖动过程把 offset 写回 store（`moveFloat`），松手不再单独落库；
 * 3. 拖动中与窗口 resize 后都把面板夹回视口（四周留 8px），不让它被拖丢。
 *
 * 拖拽是纯指针交互，不抢焦点；抓取条里的按钮（收起）照常可点。
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import { useBlueprintStore } from "../../store/blueprint.js";

const EDGE_MARGIN = 8;
const INTERACTIVE_SELECTOR = "button, a, input, textarea, select, [role='button']";

export type FloatKind = "board" | "dialogue";

export interface FloatPoint {
  x: number;
  y: number;
}

export interface FloatDragResult {
  panelRef: RefObject<HTMLDivElement | null>;
  handleProps: { onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void };
  dragging: boolean;
}

function readOffset(which: FloatKind): FloatPoint {
  const state = useBlueprintStore.getState();
  return which === "board" ? state.boardOffset : state.dialogueOffset;
}

/**
 * 把候选 offset 夹回视口：用面板当前矩形推算「平移后」的四边，越界就往回顶。
 * 没有布局信息（jsdom/首帧）时原样返回，不让测试环境误判。
 */
export function clampOffsetToViewport(
  rect: Pick<DOMRect, "left" | "right" | "top" | "bottom" | "width" | "height"> | null,
  current: FloatPoint,
  candidate: FloatPoint,
  viewport: { width: number; height: number },
): FloatPoint {
  if (!rect || (rect.width === 0 && rect.height === 0) || viewport.width <= 0 || viewport.height <= 0) {
    return candidate;
  }
  const deltaX = candidate.x - current.x;
  const deltaY = candidate.y - current.y;
  let x = candidate.x;
  let y = candidate.y;

  const left = rect.left + deltaX;
  const right = rect.right + deltaX;
  const top = rect.top + deltaY;
  const bottom = rect.bottom + deltaY;

  if (left < EDGE_MARGIN) x += EDGE_MARGIN - left;
  if (right > viewport.width - EDGE_MARGIN) x -= right - (viewport.width - EDGE_MARGIN);
  if (top < EDGE_MARGIN) y += EDGE_MARGIN - top;
  if (bottom > viewport.height - EDGE_MARGIN) y -= bottom - (viewport.height - EDGE_MARGIN);

  return { x, y };
}

function viewportSize(): { width: number; height: number } {
  if (typeof window === "undefined") return { width: 0, height: 0 };
  return { width: window.innerWidth, height: window.innerHeight };
}

export function useFloatDrag(which: FloatKind): FloatDragResult {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const originRef = useRef<{ startX: number; startY: number; base: FloatPoint } | null>(null);

  const moveTo = useCallback(
    (oriented: FloatPoint) => {
      useBlueprintStore.getState().moveFloat(which, Math.round(oriented.x), Math.round(oriented.y));
    },
    [which],
  );

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest(INTERACTIVE_SELECTOR)) return;
      event.preventDefault();
      event.stopPropagation();
      originRef.current = { startX: event.clientX, startY: event.clientY, base: readOffset(which) };
      setDragging(true);
    },
    [which],
  );

  useEffect(() => {
    if (!dragging) return;
    const onMove = (event: PointerEvent): void => {
      const origin = originRef.current;
      if (!origin) return;
      const candidate: FloatPoint = {
        x: origin.base.x + (event.clientX - origin.startX),
        y: origin.base.y + (event.clientY - origin.startY),
      };
      const current = readOffset(which);
      const rect = panelRef.current?.getBoundingClientRect() ?? null;
      moveTo(clampOffsetToViewport(rect, current, candidate, viewportSize()));
    };
    const stop = (): void => {
      originRef.current = null;
      setDragging(false);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, [dragging, moveTo, which]);

  // 窗口变小后旧 offset 可能把面板顶到屏幕外：resize 时原地夹一次。
  useEffect(() => {
    const onResize = (): void => {
      const current = readOffset(which);
      const rect = panelRef.current?.getBoundingClientRect() ?? null;
      const clamped = clampOffsetToViewport(rect, current, current, viewportSize());
      if (clamped.x !== current.x || clamped.y !== current.y) moveTo(clamped);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [moveTo, which]);

  return { panelRef, handleProps: { onPointerDown }, dragging };
}
