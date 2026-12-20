const { guard } = require("../lib/group");
const { getMedia } = require("../lib/media");
const { numberOf } = require("../lib/utils");

const onoff = (v) => (v === "on" ? true : v === "off" ? false : null);
const body = (ctx) => ctx.text.replace(/^\S+\s*/, "").trim();

module.exports = [
  {
    name: "admins", aliases: ["listadmins"], category: "group", desc: "Tag all admins",
    run: async (ctx) => {
      const info = await guard(ctx, { admin: false }); if (!info) return;
      const a = info.meta.participants.filter((p) => p.admin);
      await ctx.sock.sendMessage(ctx.from, { text: "🛡️ *Group admins*\n\n" + a.map((p) => `• @${numberOf(p.id)}`).join("\n"), mentions: a.map((p) => p.id) }, { quoted: ctx.msg });
    },
  },
  {
    name: "setname", aliases: ["gname"], category: "group", desc: "Change the group name",
    run: async (ctx) => {
      if (!(await guard(ctx, { botAdmin: true }))) return;
      const t = body(ctx); if (!t) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}setname <new name>`);
      await ctx.sock.groupUpdateSubject(ctx.from, t.slice(0, 100)); await ctx.reply("✅ Group name changed.");
    },
  },
  {
    name: "setdesc", aliases: ["gdesc"], category: "group", desc: "Change the group description",
    run: async (ctx) => {
      if (!(await guard(ctx, { botAdmin: true }))) return;
      const t = body(ctx); if (!t) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}setdesc <text>`);
      await ctx.sock.groupUpdateDescription(ctx.from, t.slice(0, 500)); await ctx.reply("✅ Description changed.");
    },
  },
  {
    name: "gpp", aliases: ["setgpp"], category: "group", desc: "Set the group picture (reply to a photo)",
    run: async (ctx) => {
      if (!(await guard(ctx, { botAdmin: true }))) return;
      const media = await getMedia(ctx, ["imageMessage"]);
      if (!media) return ctx.reply(`Reply to a photo with ${ctx.cfg.PREFIX}gpp`);
      await ctx.sock.updateProfilePicture(ctx.from, media.buffer); await ctx.reply("✅ Group picture updated.");
    },
  },
  {
    name: "add", category: "group", desc: "Add a member: .add 94771234567",
    run: async (ctx) => {
      if (!(await guard(ctx, { botAdmin: true }))) return;
      const n = (ctx.args[0] || "").replace(/\D/g, "");
      if (n.length < 8) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}add 94771234567`);
      try { await ctx.sock.groupParticipantsUpdate(ctx.from, [n + "@s.whatsapp.net"], "add"); await ctx.reply("✅ Invite/add sent."); } catch (e) { await ctx.reply("❌ I could not add that number (their privacy settings may block it)."); }
    },
  },
  {
    name: "revoke", aliases: ["resetlink"], category: "group", desc: "Reset the group invite link",
    run: async (ctx) => {
      if (!(await guard(ctx, { botAdmin: true }))) return;
      const code = await ctx.sock.groupRevokeInvite(ctx.from);
      await ctx.reply("🔗 New link:\nhttps://chat.whatsapp.com/" + code);
    },
  },
  {
    name: "lock", category: "group", desc: "Only admins can edit group info",
    run: async (ctx) => { if (!(await guard(ctx, { botAdmin: true }))) return; await ctx.sock.groupSettingUpdate(ctx.from, "locked"); await ctx.reply("🔒 Only admins can edit the group info."); },
  },
  {
    name: "unlock", category: "group", desc: "Everyone can edit group info",
    run: async (ctx) => { if (!(await guard(ctx, { botAdmin: true }))) return; await ctx.sock.groupSettingUpdate(ctx.from, "unlocked"); await ctx.reply("🔓 Everyone can edit the group info."); },
  },
  {
    name: "antispam", category: "group", desc: "Delete message floods: on/off",
    run: async (ctx) => {
      const info = await guard(ctx); if (!info) return;
      const v = onoff((ctx.args[0] || "").toLowerCase());
      if (v === null) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}antispam on | off\n(8+ messages from one person within 10 seconds are deleted)`);
      if (v && !info.isBotAdmin) return ctx.reply("❌ Make the bot a group admin first.");
      ctx.store.group(ctx.from).antispam = v; ctx.store.save();
      await ctx.reply(`🛑 Anti-spam is now *${v ? "on" : "off"}*`);
    },
  },
  {
    name: "badword", aliases: ["antibadword"], category: "group", desc: "Word filter: .badword add <word> | del | list | on | off",
    run: async (ctx) => {
      const info = await guard(ctx); if (!info) return;
      const g = ctx.store.group(ctx.from); g.badwords ||= [];
      const [sub, ...rest] = ctx.args; const w = rest.join(" ").toLowerCase().trim(); const P = ctx.cfg.PREFIX;
      switch ((sub || "").toLowerCase()) {
        case "add": if (!w) break; if (!g.badwords.includes(w)) g.badwords.push(w.slice(0, 40)); g.badwords = g.badwords.slice(0, 100); ctx.store.save(); return ctx.reply(`✅ Added. ${g.badwords.length} word(s). Filter is ${g.antibadword ? "on" : "off"}.`);
        case "del": g.badwords = g.badwords.filter((x) => x !== w); ctx.store.save(); return ctx.reply("✅ Removed.");
        case "list": return ctx.reply(g.badwords.length ? "🚫 *Filtered words*\n\n" + g.badwords.map((x) => "• " + x).join("\n") : "No words yet.");
        case "on": if (!info.isBotAdmin) return ctx.reply("❌ Make the bot a group admin first."); g.antibadword = true; ctx.store.save(); return ctx.reply("🧼 Word filter is *on*.");
        case "off": g.antibadword = false; ctx.store.save(); return ctx.reply("🧼 Word filter is *off*.");
      }
      await ctx.reply(`🧼 Usage:\n${P}badword add <word>\n${P}badword del <word>\n${P}badword list\n${P}badword on | off\n(messages containing a listed word are deleted)`);
    },
  },
];
