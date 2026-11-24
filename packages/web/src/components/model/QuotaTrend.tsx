import { Avatar } from "../Avatar.js";
import { agentName, formatResetIn, relativeTime, windowName } from "../../lib/magpieQuota.js";
import {
  lineFirstAt,
  lineLastAt,
  lineLatestLeft,
  lineResetsAt,
  paceText,
  quotaPace,
  resetAt,
  sparkEndPoint,
  sparkPath,
  type QuotaHistoryRow,
  type QuotaLine,
} from "../../lib/quotaHistory.js";

/**
 * 额度走向（模型页 → 来源 → 额度走向）。
 *
 * 内核把每次读到的「还剩多少」记下来，这里画成一条线，并回答线本身答不出的
 * 那个问题：照现在的速度，会在重置前用完吗。
 *
 * 只有一条线的窗口不画（一个点画不成线），也不替它编趋势；
 * 没有历史时整块不渲染，由调用方判断。
 */
export interface QuotaTrendProps {
  rows: readonly QuotaHistoryRow[];
  now: number;
}

/** 剩余百分比对应的颜色档，与窗口条同一套语义。 */
function leftTone(left: number): { stroke: string; text: string } {
  if (left <= 10) return { stroke: "text-danger", text: "text-danger" };
  if (left <= 25) return { stroke: "text-warn", text: "text-warn" };
  return { stroke: "text-info", text: "text-ink" };
}

function percentText(value: number): string {
  return `${Math.round(value)}%`;
}

function Spark({ line, now }: { line: QuotaLine; now: number }) {
  const left = lineLatestLeft(line) ?? 0;
  const tone = leftTone(left);
  // 线画到最后一个读数为止；重置还在将来时把 x 轴延到那一刻，
  // 右边空出来的虚线就是「从现在到重置还剩多久」。
  const reset = resetAt(line);
  const last = lineLastAt(line);
  const until = reset !== null && last !== null && reset > last ? reset : null;
  // UPG-MODEL-DESIGN-006：24px 压成一条缝，抬到 36px 才看得出走势；末端补 2.5px 圆点。
  const path = sparkPath(line.points, 100, 36, until);
  const end = sparkEndPoint(line.points, 100, 36, until);
  const first = line.points[0];
  const tail = line.points[line.points.length - 1];
  const resetText = until !== null ? formatResetIn(new Date(until).toISOString(), now) : "";
  const label =
    `${windowName(line.name)} 的额度走向：从 ${percentText(first?.left ?? left)} 到 ${percentText(tail?.left ?? left)}` +
    (resetText ? `，${resetText}` : "");
  // 横轴读不出来时没人知道那段空白是一小时还是一天：把两端写出来。
  const firstAt = lineFirstAt(line);
  const axisFrom = firstAt !== null ? relativeTime(new Date(firstAt).toISOString(), now) : "";
  const axis = axisFrom && resetText ? { from: axisFrom, to: resetText } : null;
  return (
    <>
      <svg
        className={`h-9 w-full ${tone.stroke}`}
        viewBox="0 0 100 36"
        preserveAspectRatio="none"
        role="img"
        aria-label={label}
      >
        <title>{label}</title>
        {until !== null && (
          <line
            x1={99}
            y1={0}
            x2={99}
            y2={36}
            stroke="currentColor"
            strokeWidth={1}
            strokeDasharray="2 2"
            opacity={0.45}
            vectorEffect="non-scaling-stroke"
          />
        )}
        <path d={path} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        {end ? <circle cx={end.x} cy={end.y} r={1.6} fill="currentColor" /> : null}
      </svg>
      {axis && (
        <span className="mt-0.5 flex justify-between ui-caption">
          <span>{axis.from}</span>
          <span>{axis.to}</span>
        </span>
      )}
    </>
  );
}

export function QuotaTrend({ rows, now }: QuotaTrendProps) {
  // 一条线都画不出来时说清楚为什么，别给一个空框：
  // 内核只在数字变了的时候记一笔，刚开始用的账号常常只有一份读数。
  const drawable = rows.some((row) => row.lines.some((line) => line.points.length >= 2));
  if (!drawable) {
    return (
      <p className="mt-3 ui-caption">
        每份额度至少要两份读数才画得出线，现在还没攒够。读数只在数字变了的时候记一笔，
        用过一阵再回来看。
      </p>
    );
  }
  // UPG-MODEL-DESIGN-006：条目原先是「卡片里再套一张带边框的卡」（3 层嵌套），
  // 改成父卡内的发丝分隔行，层级只剩「分区卡 → 行」。
  return (
    <ul className="mt-3 divide-y divide-line-soft" aria-label="额度走向">
      {rows.map((row) => (
        <li
          key={`${row.provider}-${row.user ?? ""}`}
          className="py-2.5 first:pt-0 last:pb-0"
        >
          <div className="flex items-center gap-2">
            <Avatar name={row.provider} />
            <span className="min-w-0 truncate text-ui-md font-semibold">{agentName(row.provider)}</span>
            {row.user && <span className="min-w-0 truncate ui-caption">{row.user}</span>}
          </div>
          <div className="mt-1 space-y-1.5">
            {row.lines
              .filter((line) => line.points.length >= 2)
              .map((line) => {
                const left = lineLatestLeft(line) ?? 0;
                const tone = leftTone(left);
                return (
                  <div key={line.name} className="flex items-center gap-2">
                    <span className="w-14 shrink-0 ui-caption">{windowName(line.name)}</span>
                    <span className="min-w-0 flex-1">
                      <Spark line={line} now={now} />
                    </span>
                    <span className={`shrink-0 ui-numeric text-ui-sm font-medium ${tone.text}`}>
                      剩 {percentText(left)}
                    </span>
                  </div>
                );
              })}
          </div>
          <div className="mt-1.5 space-y-0.5">
            {row.lines
              .filter((line) => line.points.length >= 2)
              .map((line) => {
                const pace = paceText(quotaPace(line, now, lineResetsAt(line)), now);
                if (!pace) return null;
                // 重置时刻单独写一句：曲线右端那条虚线说的就是它。
                const reset = resetAt(line);
                const resetText =
                  reset !== null && reset > now - 60 * 1000
                    ? formatResetIn(new Date(reset).toISOString(), now)
                    : "";
                return (
                  <p key={`${line.name}-pace`} className="ui-caption">
                    {windowName(line.name)}：{pace}
                    {resetText ? ` · ${resetText}` : ""}
                  </p>
                );
              })}
          </div>
        </li>
      ))}
    </ul>
  );
}
