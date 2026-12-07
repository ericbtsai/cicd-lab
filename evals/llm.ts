import Anthropic from "@anthropic-ai/sdk";
import type { z } from "zod";

export const MODEL = process.env.EVAL_MODEL ?? "claude-opus-5-5";

/**
 * Ask Claude for a JSON object and validate it against a zod schema.
 * Never trust model output blindly: parse, validate, and fail loudly.
 */
export async function askJson<T>(
  client: Anthropic,
  opts: { system: string; user: string; schema: z.ZodType<T> },
): Promise<T> {
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 8000,
    // If a safety classifier declines, the API retries on Anthropic's recommended fallback model.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low" },
    system: opts.system,
    messages: [{ role: "user", content: opts.user }],
  });

  if (response.stop_reason === "refusal") {
    throw new Error("model declined this request");
  }
  if (response.stop_reason === "max_tokens") {
    throw new Error("model hit max_tokens before finishing");
  }

  const text = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) {
    throw new Error(`no JSON object in reply: ${text.slice(0, 200)}`);
  }
  return opts.schema.parse(JSON.parse(text.slice(start, end + 1)));
}
