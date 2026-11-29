import { describe, expect, it, vi } from "vitest";
import { extractSchedulesWithLlm, redactPiiText } from "./llmScheduleExtractor.js";

describe("llmScheduleExtractor", () => {
  it("本地脱敏后调用大语言模型接口直接识别日程，并实时触发 onTrace 过程回调", async () => {
    expect(redactPiiText("联系13812345678或a@b.com")).toBe("联系<PHONE_1>或<EMAIL_1>");

    const traces: string[] = [];
    const fetchMock = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const body = String(init?.body ?? "");
      expect(body).not.toContain("13812345678");
      expect(body).toContain("<PHONE_1>");
      expect(body).toContain("当前实时时间：");
      expect(body).toContain("星期");
      expect(body).toContain("UTC");
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                reasoning_content: "识别到周四下午2点有科研组会，优先级高。",
                content: JSON.stringify([
                  {
                    title: "科研组会",
                    logSummary: "下午2点参加科研组会",
                    startHour: 14,
                    durationMin: 60,
                    priority: 5,
                    sourceIndex: 0,
                  },
                ]),
              },
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });

    const res = await extractSchedulesWithLlm(
      [
        {
          source: "wechat",
          originLabel: "WECHAT · 科研群",
          tsSec: 1000,
          text: "下午2点组会，联系13812345678",
        },
      ],
      {
        baseUrl: "https://api.deepseek.com/v1",
        apiKey: "sk-test",
        model: "deepseek-v4-pro",
        anchorDate: "2026-11-30",
        onTrace: (ev) => traces.push(ev.stage),
      },
      fetchMock as unknown as typeof fetch,
    );

    expect(res).toHaveLength(1);
    expect(res[0]!.title).toBe("科研组会");
    expect(res[0]!.priority).toBe(5);
    expect(res[0]!.originLabel).toBe("WECHAT · 科研群");
    expect(traces).toEqual(["prompt_ready", "response_received", "parsed"]);
  });

  it("自动清洗 API Key 中的零宽字符，遇到中文密钥抛出清晰提示", async () => {
    const cleanFetch = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      expect((init?.headers as Record<string, string>)?.Authorization).toBe("Bearer sk-clean-123");
      return new Response(JSON.stringify({ choices: [{ message: { content: "[]" } }] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });

    await extractSchedulesWithLlm(
      [{ source: "qq", originLabel: "QQ · 群", tsSec: 1, text: "明天开会" }],
      { baseUrl: "https://api.deepseek.com/v1", apiKey: "\u200BBearer sk-clean-123\u3000", model: "deepseek-chat" },
      cleanFetch as unknown as typeof fetch,
    );

    await expect(
      extractSchedulesWithLlm(
        [{ source: "qq", originLabel: "QQ · 群", tsSec: 1, text: "明天开会" }],
        { baseUrl: "https://api.deepseek.com/v1", apiKey: "sk-测试", model: "deepseek-chat" },
        cleanFetch as unknown as typeof fetch,
      ),
    ).rejects.toThrow("API Key 包含中文");
  });
});
