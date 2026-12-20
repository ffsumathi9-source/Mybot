const { guard, isAdminOf } = require("../lib/group");
const { numberOf } = require("../lib/utils");
const WARN_LIMIT = 3;

module.exports = [
  {
    name: "warn", category: "group", desc: "Warn a member, 3 warnings = removed (reply or @mention)",
    run: async (ctx) => {
      const info = await guard(ctx); if (!info) return;
      const t = ctx.targets[0];
      if (!t) return ctx.reply(`Reply to a member or @mention them.\nExample: ${ctx.cfg.PREFIX}warn @user`);
      if (isAdminOf(info.meta, t) || numberOf(t) === ctx.bot.number) return ctx.reply("❌ Can't warn admins or the owner.");
      const g = ctx.store.group(ctx.from), n = numberOf(t);
      g.warns ||= {};
      g.warns[n] = (g.warns[n] || 0) + 1;
      const count = g.warns[n];
      if (count >= WARN_LIMIT && info.isBotAdmin) {
        delete g.warns[n]; ctx.store.save();
        await ctx.sock.groupParticipantsUpdate(ctx.from, [t], "remove");
        return ctx.sock.sendMessage(ctx.from, { text: `🚫 @${n} reached ${WARN_LIMIT} warnings and was removed.`, mentions: [t] });
      }
      ctx.store.save();
      await ctx.sock.sendMessage(ctx.from, { text: `⚠️ @${n} warning *${count}/${WARN_LIMIT}*${count >= WARN_LIMIT ? "\n(make me an admin so I can remove at 3)" : ""}`, mentions: [t] }, { quoted: ctx.msg });
    },
  },
  {
    name: "warns", category: "group", desc: "Show the warnings in this group",
    run: async (ctx) => {
      const info = await guard(ctx); if (!info) return;
      const w = Object.entries(ctx.store.group(ctx.from).warns || {}).filter(([, c]) => c > 0);
      if (!w.length) return ctx.reply("✅ Nobody has warnings.");
      await ctx.sock.sendMessage(ctx.from, { text: "⚠️ *Warnings*\n\n" + w.map(([n, c]) => `@${n}: ${c}/${WARN_LIMIT}`).join("\n"), mentions: w.map(([n]) => n + "@s.whatsapp.net") }, { quoted: ctx.msg });
    },
  },
  {
    name: "resetwarn", category: "group", desc: "Clear a member's warnings (reply or @mention)",
    run: async (ctx) => {
      const info = await guard(ctx); if (!info) return;
      if (!ctx.targets.length) return ctx.reply("Reply to a member or @mention them.");
      const g = ctx.store.group(ctx.from);
      for (const t of ctx.targets) if (g.warns) delete g.warns[numberOf(t)];
      ctx.store.save();
      await ctx.reply("✅ Warnings cleared.");
    },
  },
  {
    name: "setrules", category: "group", desc: "Set the group rules: .setrules text",
    run: async (ctx) => {
      const info = await guard(ctx); if (!info) return;
      const t = ctx.text.replace(/^\S+\s*/, "").trim();
      if (!t) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}setrules <text>   (off = delete)`);
      ctx.store.group(ctx.from).rules = t.toLowerCase() === "off" ? undefined : t.slice(0, 2000);
      ctx.store.save();
      await ctx.reply(t.toLowerCase() === "off" ? "🗑️ Rules removed." : "✅ Rules saved. Everyone can read them with " + ctx.cfg.PREFIX + "rules");
    },
  },
  {
    name: "rules", category: "group", desc: "Show the group rules",
    run: async (ctx) => {
      const info = await guard(ctx, { admin: false }); if (!info) return;
      const r = ctx.store.group(ctx.from).rules;
      await ctx.reply(r ? `📜 *Rules of ${info.meta.subject}*\n\n${r}` : "No rules set yet. Admins: " + ctx.cfg.PREFIX + "setrules <text>");
    },
  },
  {
    name: "setwelcome", category: "group", desc: "Custom welcome: .setwelcome Hi {name}, welcome to {group}!",
    run: async (ctx) => {
      const info = await guard(ctx); if (!info) return;
      const t = ctx.text.replace(/^\S+\s*/, "").trim();
      if (!t) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}setwelcome Hi {name}, welcome to {group}!\n(off = default text). Turn welcome on with ${ctx.cfg.PREFIX}welcome on`);
      ctx.store.group(ctx.from).welcomeText = t.toLowerCase() === "off" ? undefined : t.slice(0, 1000);
      ctx.store.save();
      await ctx.reply(t.toLowerCase() === "off" ? "✅ Back to the default welcome text." : "✅ Welcome text saved (use " + ctx.cfg.PREFIX + "welcome on to enable it).");
    },
  },
];
