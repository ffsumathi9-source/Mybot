module.exports = {
  name: "afk", aliases: ["away"], category: "utility", desc: "Away mode: .afk gone to sleep (again to turn off)",
  run: async (ctx) => {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only command.");
    const off = ctx.args[0]?.toLowerCase() === "off" || (!ctx.args.length && ctx.store.data.afk);
    if (off) { ctx.store.data.afk = null; ctx.store.save(); return ctx.reply("👋 Welcome back! Away mode is OFF."); }
    ctx.store.data.afk = { since: Date.now(), reason: ctx.args.join(" ").slice(0, 200) };
    ctx.store.save();
    await ctx.reply(`💤 Away mode is ON${ctx.args.length ? `: ${ctx.args.join(" ")}` : ""}\nPeople who message you privately (or @mention you) get one polite answer.\nTurn it off with ${ctx.cfg.PREFIX}afk off`);
  },
};
