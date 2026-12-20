const MAX = 100;
const ownerOnly = (ctx) => (ctx.isOwner ? false : (ctx.reply("❌ Owner only command."), true));

module.exports = [
  {
    name: "note", aliases: ["addnote"], category: "utility", desc: "Save a note: .note buy milk",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      const t = ctx.args.join(" ").trim() || ctx.quoted?.message?.conversation || ctx.quoted?.message?.extendedTextMessage?.text || "";
      if (!t) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}note <text>  (or reply to a message)`);
      const list = (ctx.store.data.notes ||= []);
      if (list.length >= MAX) return ctx.reply(`❌ You already have ${MAX} notes.`);
      list.push({ t: t.slice(0, 1000), at: Date.now() }); ctx.store.save();
      await ctx.reply(`📝 Saved as note #${list.length}`);
    },
  },
  {
    name: "notes", category: "utility", desc: "Show your notes",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      const list = ctx.store.data.notes || [];
      await ctx.reply(list.length ? "📒 *Your notes*\n\n" + list.map((n, i) => `${i + 1}. ${n.t}`).join("\n\n") + `\n\nDelete: ${ctx.cfg.PREFIX}delnote <number>` : "You have no notes.");
    },
  },
  {
    name: "delnote", category: "utility", desc: "Delete a note by its number",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      const list = ctx.store.data.notes || [], n = Number(ctx.args[0]);
      if (!n || n < 1 || n > list.length) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}delnote <number from ${ctx.cfg.PREFIX}notes>`);
      list.splice(n - 1, 1); ctx.store.save();
      await ctx.reply(`🗑️ Note #${n} deleted.`);
    },
  },
];
