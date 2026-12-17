import "server-only";
import Anthropic from "@anthropic-ai/sdk";

const MODEL = "claude-haiku-5-5";

export const aiIsOn = () => Boolean(process.env.ANTHROPIC_API_KEY);

// Asks Claude a question and gets back data in the exact shape we asked for.
export async function askClaude<T>(system: string, question: string, schema: Record<string, unknown>): Promise<T> {
  const client = new Anthropic({ timeout: 25_000, maxRetries: 1 });
  const reply = await client.messages.create({
    model: process.env.CLAUDE_MODEL || MODEL,
    max_tokens: 1500,
    system,
    messages: [{ role: "user", content: question }],
    output_config: { format: { type: "json_schema", schema } },
  });
  const text = reply.content.find((block) => block.type === "text")?.text;
  if (!text) throw new Error("The AI reply was empty.");
  return JSON.parse(text) as T;
}
