const ai = require("../lib/ai");
module.exports = [{
  name: "ai", aliases: ["ask", "chat"], category: "ai", desc: "Ask the AI anything", timeoutSec: 90,
  run: async ({ args, reply, cfg, bot }) => {
    const q = args.join(" ").trim();
    if (!q) return reply(`Usage: ${cfg.PREFIX}ai <your question>`);
    const r = await ai.ask(bot, { system: "You are a helpful WhatsApp assistant. Reply in the same language the user writes in. Keep answers short and clear.", prompt: q });
    await reply(r.error || r.text);
  },
},
{
  name: "summary", aliases: ["summarize", "tldr"], category: "ai", desc: "Summarize a long message (reply to it)", timeoutSec: 90,
  run: async ({ args, reply, cfg, bot, quoted }) => {
    const text = args.join(" ").trim() || quoted?.message?.conversation || quoted?.message?.extendedTextMessage?.text || "";
    if (text.length < 80) return reply(`Reply to a long message with ${cfg.PREFIX}summary (or write the text after the command).`);
    const r = await ai.ask(bot, { system: "Summarize the user's text in a few short bullet points. Reply in the same language as the text.", prompt: text.slice(0, 6000), maxTokens: 500 });
    await reply(r.error || "📝 *Summary*\n\n" + r.text);
  },
}];
