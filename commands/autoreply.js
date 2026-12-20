const MAX = 50;
module.exports = {
  name: "autoreply", aliases: ["ar"], category: "auto", desc: "Keyword answers: .autoreply add hi | Hello! (then .autoreply on)",
  run: async (ctx) => {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only command.");
    const list = (ctx.store.data.autoreplies ||= []); const P = ctx.cfg.PREFIX;
    const sub = (ctx.args[0] || "").toLowerCase();
    const rest = ctx.text.replace(/^\S+\s+\S+\s*/, "").trim();
    if (sub === "add") {
      const [k, ...v] = rest.split("|"); const key = (k || "").trim().toLowerCase(), val = v.join("|").trim();
      if (!key || !val) return ctx.reply(`Usage: ${P}autoreply add <word or phrase> | <answer>\nExample: ${P}autoreply add price | The price is Rs. 500`);
      if (list.length >= MAX) return ctx.reply(`❌ Maximum ${MAX} rules.`);
      list.push({ k: key.slice(0, 60), v: val.slice(0, 800) }); ctx.store.save();
      return ctx.reply(`✅ Rule #${list.length} added. Auto reply is ${ctx.cfg.AUTO_REPLY ? "ON" : "OFF - turn it on with " + P + "autoreply on"}.`);
    }
    if (sub === "del") { const n = parseInt(ctx.args[1], 10); if (!list[n - 1]) return ctx.reply("❌ No such rule."); list.splice(n - 1, 1); ctx.store.save(); return ctx.reply("🗑️ Removed."); }
    if (sub === "on" || sub === "off") { ctx.cfg.AUTO_REPLY = sub === "on"; ctx.store.setFlag("AUTO_REPLY", ctx.cfg.AUTO_REPLY); return ctx.reply(`💬 Auto reply is now *${sub.toUpperCase()}*`); }
    await ctx.reply(`💬 *Auto reply* is ${ctx.cfg.AUTO_REPLY ? "✅ ON" : "❌ OFF"}\n\n${list.length ? list.map((r, i) => `${i + 1}. “${r.k}” → ${r.v.slice(0, 60)}`).join("\n") : "No rules yet."}\n\n${P}autoreply add <word> | <answer>\n${P}autoreply del <number>\n${P}autoreply on | off\n_(Answers only in private chats, once per 30 s per person.)_`);
  },
};
