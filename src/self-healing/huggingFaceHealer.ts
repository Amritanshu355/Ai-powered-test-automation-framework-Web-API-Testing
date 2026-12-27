import "dotenv/config";
export interface HealingContext {
  brokenSelector: string;
  elementDescription: string;
  domSnippet: string;
}
export async function suggestSelector(
  ctx: HealingContext,
  transport: typeof fetch = fetch,
) {
  const groq = process.env.SELECTOR_PROVIDER === "groq";
  const key = groq ? process.env.GROQ_API_KEY : process.env.HUGGINGFACE_API_KEY;
  const model = groq ? process.env.GROQ_MODEL : process.env.HF_MODEL;
  if (!key || !model)
    throw Error(
      groq
        ? "Set GROQ_API_KEY and GROQ_MODEL"
        : "Set HUGGINGFACE_API_KEY and HF_MODEL to enable recovery",
    );
  const r = await transport(
    groq
      ? "https://api.groq.com/openai/v1/chat/completions"
      : "https://router.huggingface.co/v1/chat/completions",
    {
      method: "POST",
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        max_tokens: 64,
        messages: [
          {
            role: "system",
            content:
              "Choose exactly one CSS selector from candidates for the described control. Return only the selector.",
          },
          {
            role: "user",
            content: JSON.stringify({
              description: ctx.elementDescription,
              candidates: ctx.domSnippet,
            }),
          },
        ],
      }),
    },
  );
  if (!r.ok) throw Error("Model request failed: " + r.status);
  const suggestedSelector = (
    await r.json()
  ).choices?.[0]?.message?.content?.trim();
  if (!suggestedSelector) throw Error("Empty model suggestion");
  return { suggestedSelector };
}
