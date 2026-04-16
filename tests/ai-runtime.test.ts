import { describe, expect, it, vi } from "vitest";

import {
  extractResponseText,
  getAiModelForAction,
  invokeOpenAiText,
  readAiRuntimeConfig
} from "../src/features/ai/runtime";

describe("ai runtime", () => {
  it("reads runtime config with sensible GPT-5.4 defaults", () => {
    const config = readAiRuntimeConfig({
      OPENAI_API_KEY: "sk-test"
    });

    expect(config).toEqual({
      apiKey: "sk-test",
      baseUrl: "https://api.openai.com/v1",
      defaultModel: "gpt-5.4-mini",
      proModel: "gpt-5.4"
    });
  });

  it("selects lighter and heavier models by AI action", () => {
    const config = readAiRuntimeConfig({
      OPENAI_API_KEY: "sk-test",
      OPENAI_MODEL_DEFAULT: "gpt-5.4-mini",
      OPENAI_MODEL_PRO: "gpt-5.4"
    });

    expect(getAiModelForAction("suggest-next-step", config)).toBe("gpt-5.4-mini");
    expect(getAiModelForAction("summarize-document", config)).toBe("gpt-5.4");
  });

  it("extracts text from the top-level output_text helper or message output items", () => {
    expect(extractResponseText({ output_text: "hello" })).toBe("hello");
    expect(
      extractResponseText({
        output: [
          {
            type: "message",
            content: [{ type: "output_text", text: "fallback text" }]
          }
        ]
      })
    ).toBe("fallback text");
  });

  it("calls the official responses endpoint and returns generated text", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ output_text: "AI result" })
    });
    const config = readAiRuntimeConfig({ OPENAI_API_KEY: "sk-test" });

    const text = await invokeOpenAiText(fetchMock, config, {
      actionId: "translate-document",
      locale: "zh",
      toolSlug: "pdf-to-word",
      fileNames: ["demo.pdf"],
      contextText: "Example source text"
    });

    expect(text).toBe("AI result");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://api.openai.com/v1/responses");
  });
});
