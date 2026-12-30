// The AI key belongs to the host, so every bot has a small daily limit.
const LIMIT = Number(process.env.AI_DAILY_LIMIT || 10);

async function ask(bot, { system, prompt, maxTokens = 700, image = null }) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { error: "❌ AI is not enabled on this server." };
  const day = new Date().toISOString().slice(0, 10);
  if (bot.aiUse.day !== day) bot.aiUse = { day, count: 0 };
  if (bot.aiUse.count >= LIMIT) return { error: `⏳ Daily AI limit reached (${LIMIT}). Try again tomorrow.` };
  bot.aiUse.count++;
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: bot.cfg.AI_MODEL, max_tokens: maxTokens, system, messages: [{ role: "user", content: image ? [{ type: "image", source: { type: "base64", media_type: image.mediaType, data: image.data } }, { type: "text", text: prompt }] : prompt }] }),
    signal: AbortSignal.timeout(60000),
  });
  const j = await res.json();
  if (!res.ok) return { error: "❌ AI error: " + (j.error?.message || res.status) };
  return { text: j.content.filter((b) => b.type === "text").map((b) => b.text).join("\n") || "…" };
}
module.exports = { ask };
