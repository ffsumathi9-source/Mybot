const { guard, isAdminOf } = require("../lib/group");
const { numberOf } = require("../lib/utils");

const onoff = (v) => (v === "on" ? true : v === "off" ? false : null);

module.exports = [
  {
    name: "tagall", aliases: ["everyone"], category: "group", desc: "Mention every member",
    run: async (ctx) => {
      const info = await guard(ctx); if (!info) return;
      const ps = info.meta.participants;
      let t = `📢 *${ctx.args.join(" ") || "Attention everyone!"}*\n\n`;
      for (const p of ps) t += `◦ @${numberOf(p.id)}\n`;
      await ctx.sock.sendMessage(ctx.from, { text: t, mentions: ps.map((p) => p.id) }, { quoted: ctx.msg });
    },
  },
  {
    name: "hidetag", aliases: ["announce"], category: "group", desc: "Message that silently tags everyone",
    run: async (ctx) => {
      const info = await guard(ctx); if (!info) return;
      await ctx.sock.sendMessage(ctx.from, { text: ctx.args.join(" ") || "📢", mentions: info.meta.participants.map((p) => p.id) });
    },
  },
  {
    name: "kick", aliases: ["remove"], category: "group", desc: "Remove member (reply or @mention)",
    run: async (ctx) => {
      const info = await guard(ctx, { botAdmin: true }); if (!info) return;
      if (!ctx.targets.length) return ctx.reply(`Reply to a member or @mention them.\nExample: ${ctx.cfg.PREFIX}kick @user`);
      const list = ctx.targets.filter((j) => !isAdminOf(info.meta, j) && numberOf(j) !== ctx.bot.number);
      if (!list.length) return ctx.reply("❌ Can't remove admins or the owner.");
      await ctx.sock.groupParticipantsUpdate(ctx.from, list, "remove");
      await ctx.reply(`✅ Removed ${list.length} member(s).`);
    },
  },
  {
    name: "promote", category: "group", desc: "Make member admin (reply or @mention)",
    run: async (ctx) => {
      const info = await guard(ctx, { botAdmin: true }); if (!info) return;
      if (!ctx.targets.length) return ctx.reply("Reply to a member or @mention them.");
      await ctx.sock.groupParticipantsUpdate(ctx.from, ctx.targets, "promote");
      await ctx.reply("✅ Promoted.");
    },
  },
  {
    name: "demote", category: "group", desc: "Remove admin rights (reply or @mention)",
    run: async (ctx) => {
      const info = await guard(ctx, { botAdmin: true }); if (!info) return;
      if (!ctx.targets.length) return ctx.reply("Reply to a member or @mention them.");
      await ctx.sock.groupParticipantsUpdate(ctx.from, ctx.targets, "demote");
      await ctx.reply("✅ Demoted.");
    },
  },
  {
    name: "mute", category: "group", desc: "Only admins can send messages",
    run: async (ctx) => {
      if (!(await guard(ctx, { botAdmin: true }))) return;
      await ctx.sock.groupSettingUpdate(ctx.from, "announcement");
      await ctx.reply("🔇 Group muted (admins only).");
    },
  },
  {
    name: "unmute", category: "group", desc: "Everyone can send messages",
    run: async (ctx) => {
      if (!(await guard(ctx, { botAdmin: true }))) return;
      await ctx.sock.groupSettingUpdate(ctx.from, "not_announcement");
      await ctx.reply("🔊 Group unmuted.");
    },
  },
  {
    name: "link", aliases: ["grouplink"], category: "group", desc: "Get the group invite link",
    run: async (ctx) => {
      if (!(await guard(ctx, { botAdmin: true }))) return;
      await ctx.reply("https://chat.whatsapp.com/" + (await ctx.sock.groupInviteCode(ctx.from)));
    },
  },
  {
    name: "ginfo", aliases: ["groupinfo"], category: "group", desc: "Show group information",
    run: async (ctx) => {
      const info = await guard(ctx, { admin: false }); if (!info) return;
      const m = info.meta, g = ctx.store.group(ctx.from);
      await ctx.reply(`*${m.subject}*\n\n👥 Members: ${m.participants.length}\n🛡️ Admins: ${m.participants.filter((p) => p.admin).length}\n📅 Created: ${new Date(m.creation * 1000).toDateString()}\n🔗 Antilink: ${g.antilink ? "on" : "off"}\n👋 Welcome: ${g.welcome ? "on" : "off"}\n\n${m.desc || ""}`);
    },
  },
  {
    name: "antilink", category: "group", desc: "Delete WhatsApp group links: on/off",
    run: async (ctx) => {
      const info = await guard(ctx); if (!info) return;
      const v = onoff((ctx.args[0] || "").toLowerCase());
      if (v === null) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}antilink on | off`);
      if (v && !info.isBotAdmin) return ctx.reply("❌ Make the bot a group admin first (it must be able to delete messages).");
      ctx.store.group(ctx.from).antilink = v; ctx.store.save();
      await ctx.reply(`🔗 Antilink is now *${v ? "on" : "off"}*`);
    },
  },
  {
    name: "welcome", category: "group", desc: "Welcome/goodbye messages: on/off",
    run: async (ctx) => {
      const info = await guard(ctx); if (!info) return;
      const v = onoff((ctx.args[0] || "").toLowerCase());
      if (v === null) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}welcome on | off`);
      ctx.store.group(ctx.from).welcome = v; ctx.store.save();
      await ctx.reply(`👋 Welcome messages are now *${v ? "on" : "off"}*`);
    },
  },
];
