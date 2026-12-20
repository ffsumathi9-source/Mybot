const { getMedia } = require("../lib/media");
const { selfJid } = require("../lib/self");
const { numberOf } = require("../lib/utils");

const ownerOnly = (ctx) => (ctx.isOwner ? false : (ctx.reply("❌ Owner only command."), true));
const body = (ctx) => ctx.text.replace(/^\S+\s*/, "").trim();
const target = (ctx) => ctx.targets[0] || ((ctx.args[0] || "").replace(/\D/g, "").length >= 8 ? ctx.args[0].replace(/\D/g, "") + "@s.whatsapp.net" : null);

module.exports = [
  {
    name: "botname", category: "owner", desc: "Change the name shown in your menu",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      const t = body(ctx);
      if (!t) return ctx.reply(`Current name: *${ctx.cfg.BOT_NAME}*\nUsage: ${ctx.cfg.PREFIX}botname <new name>`);
      ctx.cfg.BOT_NAME = t.slice(0, 40); ctx.store.setFlag("BOT_NAME", ctx.cfg.BOT_NAME);
      await ctx.reply(`✅ Bot name is now *${ctx.cfg.BOT_NAME}*`);
    },
  },
  {
    name: "menuimage", category: "owner", desc: "Menu picture: .menuimage https://link-to-image",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      const u = ctx.args[0];
      if (!u || !/^https:\/\/\S+$/i.test(u)) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}menuimage https://...jpg   (a direct https link to a picture)`);
      ctx.cfg.MENU_IMAGE_URL = u; ctx.cfg.ALIVE_IMAGE_URL = u; ctx.store.setFlag("MENU_IMAGE_URL", u); ctx.store.setFlag("ALIVE_IMAGE_URL", u);
      await ctx.reply("✅ Menu picture changed. Try " + ctx.cfg.PREFIX + "menu");
    },
  },
  {
    name: "setpp", category: "owner", desc: "Set your profile picture (reply to a photo)",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      const media = await getMedia(ctx, ["imageMessage"]);
      if (!media) return ctx.reply(`Reply to a photo with ${ctx.cfg.PREFIX}setpp`);
      await ctx.sock.updateProfilePicture(selfJid(ctx.bot).replace(/@lid$/, "@s.whatsapp.net"), media.buffer);
      await ctx.reply("✅ Profile picture updated.");
    },
  },
  {
    name: "setbio", aliases: ["setabout"], category: "owner", desc: "Change your About text",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      const t = body(ctx); if (!t) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}setbio <text>`);
      await ctx.sock.updateProfileStatus(t.slice(0, 139)); await ctx.reply("✅ About updated.");
    },
  },
  {
    name: "getpp", aliases: ["pp"], category: "tools", desc: "Get someone's profile picture (reply / @mention)",
    run: async (ctx) => {
      const jid = target(ctx) || (ctx.isGroup ? null : ctx.from);
      if (!jid) return ctx.reply(`Reply to someone or @mention them: ${ctx.cfg.PREFIX}getpp @user`);
      try {
        const url = await ctx.sock.profilePictureUrl(jid, "image");
        await ctx.sock.sendMessage(ctx.from, { image: { url }, caption: `🖼️ @${numberOf(jid)}`, mentions: [jid] }, { quoted: ctx.msg });
      } catch (e) { await ctx.reply("❌ No picture available (none set, or hidden by their privacy settings)."); }
    },
  },
  {
    name: "block", category: "owner", desc: "Block a number (reply / @mention / number)",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return; const j = target(ctx);
      if (!j) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}block @user | 94771234567`);
      await ctx.sock.updateBlockStatus(j, "block"); await ctx.reply("🚫 Blocked.");
    },
  },
  {
    name: "unblock", category: "owner", desc: "Unblock a number",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return; const j = target(ctx);
      if (!j) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}unblock @user | 94771234567`);
      await ctx.sock.updateBlockStatus(j, "unblock"); await ctx.reply("✅ Unblocked.");
    },
  },
  {
    name: "join", category: "owner", desc: "Join a group: .join <invite link>",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      const m = /chat\.whatsapp\.com\/([A-Za-z0-9]{10,})/.exec(ctx.text);
      if (!m) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}join https://chat.whatsapp.com/XXXX`);
      try { await ctx.sock.groupAcceptInvite(m[1]); await ctx.reply("✅ Joined."); } catch (e) { await ctx.reply("❌ Could not join (link expired or the group is full)."); }
    },
  },
  {
    name: "leave", category: "owner", desc: "Leave this group",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      if (!ctx.isGroup) return ctx.reply("❌ Use this inside a group.");
      await ctx.reply("👋 Bye!"); await ctx.sock.groupLeave(ctx.from);
    },
  },
];
