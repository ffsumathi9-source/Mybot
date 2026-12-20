const { parseWhen } = require("../lib/timeparse");
const { numberOf } = require("../lib/utils");
const MAX = 30;
const fmt = (at, tz) => new Date(at).toLocaleString("en-GB", { timeZone: tz, dateStyle: "medium", timeStyle: "short" });
const ownerOnly = (ctx) => (ctx.isOwner ? false : (ctx.reply("❌ Owner only command."), true));

module.exports = [
  {
    name: "schedule", aliases: ["later", "sendlater"], category: "utility", desc: "Send a message later: .schedule 00:00 Happy birthday!",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      const [when, ...rest] = ctx.args; const text = rest.join(" ").trim(); const P = ctx.cfg.PREFIX;
      const at = parseWhen(when, ctx.cfg.TIMEZONE);
      if (!at || !text) return ctx.reply(`⏰ Usage (in the chat where the message should go):\n• ${P}schedule 00:00 Happy birthday! 🎂\n• ${P}schedule 2h Don't forget the meeting\n• ${P}schedule 7:30am Good morning!\n\nSee: ${P}scheduled · Cancel: ${P}unschedule <number>`);
      if (at - Date.now() > 31 * 86400000) return ctx.reply("❌ That is too far away (max 31 days).");
      const list = (ctx.store.data.scheduled ||= []);
      if (list.length >= MAX) return ctx.reply(`❌ You already have ${MAX} scheduled messages.`);
      list.push({ at, jid: ctx.from, text: text.slice(0, 1500) }); list.sort((a, b) => a.at - b.at); ctx.store.save();
      await ctx.reply(`✅ Scheduled for *${fmt(at, ctx.cfg.TIMEZONE)}*\n💬 ${text.slice(0, 200)}\n_It will be sent from your account to this chat._`);
    },
  },
  {
    name: "scheduled", category: "utility", desc: "Your scheduled messages",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      const list = ctx.store.data.scheduled || [];
      await ctx.reply(list.length ? "⏰ *Scheduled*\n\n" + list.map((r, i) => `${i + 1}. ${fmt(r.at, ctx.cfg.TIMEZONE)}\n   → ${r.jid.endsWith("@g.us") ? "a group" : "+" + numberOf(r.jid)}: ${r.text.slice(0, 60)}`).join("\n\n") : "Nothing scheduled.");
    },
  },
  {
    name: "unschedule", category: "utility", desc: "Cancel a scheduled message by number",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      const list = ctx.store.data.scheduled || [], n = Number(ctx.args[0]);
      if (!n || n < 1 || n > list.length) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}unschedule <number from ${ctx.cfg.PREFIX}scheduled>`);
      list.splice(n - 1, 1); ctx.store.save(); await ctx.reply("🗑️ Cancelled.");
    },
  },
];
