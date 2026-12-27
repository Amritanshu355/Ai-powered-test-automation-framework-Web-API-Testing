import { test, expect } from "@playwright/test";
import { suggestSelector } from "../../self-healing/huggingFaceHealer";
const ctx = {
  elementDescription: "Send",
  brokenSelector: "#missing",
  domSnippet: "[]",
};
test.beforeEach(() => {
  process.env.SELECTOR_PROVIDER = "hf";
  process.env.HF_MODEL = "fixture";
  process.env.HUGGINGFACE_API_KEY = "fixture";
});
test("router maps chat response", async () => {
  const result = await suggestSelector(ctx, async (url, options) => {
    expect(String(url)).toBe(
      "https://router.huggingface.co/v1/chat/completions",
    );
    expect(JSON.parse(String(options?.body)).model).toBe("fixture");
    return Response.json({ choices: [{ message: { content: "  #send  " } }] });
  });
  expect(result.suggestedSelector).toBe("#send");
});
test("provider errors omit response contents", async () => {
  await expect(
    suggestSelector(ctx, async () => new Response("private", { status: 429 })),
  ).rejects.toThrow(/^Model request failed: 429$/);
});
test("empty prediction rejected", async () => {
  await expect(
    suggestSelector(ctx, async () => Response.json({ choices: [] })),
  ).rejects.toThrow("Empty model suggestion");
});
test("Groq uses its own endpoint and key", async () => {
  const original = { ...process.env };
  try {
    Object.assign(process.env, {
      SELECTOR_PROVIDER: "groq",
      GROQ_API_KEY: "example",
      GROQ_MODEL: "mock",
    });
    await suggestSelector(ctx, async (url, options) => {
      expect(String(url)).toBe(
        "https://api.groq.com/openai/v1/chat/completions",
      );
      expect(new Headers(options?.headers).get("Authorization")).toBe(
        "Bearer example",
      );
      expect(JSON.parse(String(options?.body)).model).toBe("mock");
      return Response.json({ choices: [{ message: { content: "#send" } }] });
    });
  } finally {
    process.env = original;
  }
});
