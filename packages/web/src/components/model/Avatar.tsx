/**
 * 兼容层：彩色首字母头像的实现已统一到 `components/Avatar.tsx`（variant="color"）。
 * 保留本文件只是因为模型页与 model/* 子组件都从这里导入，避免一次性改动十余处 import。
 */
export { Avatar, avatarColor } from "../Avatar.js";
