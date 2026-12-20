const { parseWhen } = require("../lib/timeparse");
const MAX = 50;
const fmt = (at, tz) => new Date(at).toLocaleString("en-GB", { timeZone: tz, dateStyle: "medium", timeStyle: "short" });

module.exports = [
  {
    name: "remind", aliases: ["reminder", "rem"], category: "utility", desc: "Reminder: .remind 30m call mom | .remind 18:30 gym",
    run: async (ctx) => {
      if (!ctx.isOwner) return ctx.reply("❌ Owner only command.");
      const [when, ...rest] = ctx.args;
      const text = rest.join(" ").trim();
      const P = ctx.cfg.PREFIX;
      const at = parseWhen(when, ctx.cfg.TIMEZONE);
      if (!at || !text) return ctx.reply(`⏰ Usage:\n• ${P}remind 30m call mom\n• ${P}remind 2h30m send the file\n• ${P}remind 18:30 gym\n• ${P}remind 7am wake up\n\nSee them with ${P}reminders`);
      if (at - Date.now() > 366 * 86400000) return ctx.reply("❌ That is too far away (max 1 year).");
      const list = (ctx.store.data.reminders ||= []);
      if (list.length >= MAX) return ctx.reply(`❌ You already have ${MAX} reminders.`);
      list.push({ at, text: text.slice(0, 300) });
      list.sort((a, b) => a.at - b.at);
      ctx.store.save();
      await ctx.reply(`✅ I will remind you on *${fmt(at, ctx.cfg.TIMEZONE)}*\n📝 ${text.slice(0, 300)}`);
    },
  },
  {
    name: "reminders", aliases: ["reminderlist"], category: "utility", desc: "Show your reminders",
    run: async (ctx) => {
      if (!ctx.isOwner) return ctx.reply("❌ Owner only command.");
      const list = ctx.store.data.reminders || [];
      await ctx.reply(list.length ? "⏰ *Your reminders*\n\n" + list.map((r, i) => `${i + 1}. ${fmt(r.at, ctx.cfg.TIMEZONE)}\n   ${r.text}`).join("\n\n") + `\n\nDelete: ${ctx.cfg.PREFIX}delremind <number>` : "You have no reminders.");
    },
  },
  {
    name: "delremind", category: "utility", desc: "Delete a reminder by its number",
    run: async (ctx) => {
      if (!ctx.isOwner) return ctx.reply("❌ Owner only command.");
      const list = ctx.store.data.reminders || [], n = Number(ctx.args[0]);
      if (!n || n < 1 || n > list.length) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}delremind <number from ${ctx.cfg.PREFIX}reminders>`);
      const [x] = list.splice(n - 1, 1); ctx.store.save();
      await ctx.reply(`🗑️ Deleted: ${x.text}`);
    },
  },
];
