const { getMedia } = require("../lib/media");
const { runHeavy } = require("../lib/heavy");

module.exports = [
  {
    name: "sticker", aliases: ["s", "stk"], category: "tools", desc: "Image/video -> sticker (reply or send with caption)",
    run: async (ctx) => {
      const media = await getMedia(ctx, ["imageMessage", "videoMessage"]);
      if (!media) return ctx.reply(`Reply to an image/video with ${ctx.cfg.PREFIX}sticker`);
      try {
        const { Sticker, StickerTypes } = require("wa-sticker-formatter");
        const out = await runHeavy(() => new Sticker(media.buffer, {
          pack: ctx.cfg.STICKER_PACK, author: ctx.cfg.BOT_NAME, type: StickerTypes.FULL, quality: 60,
        }).toBuffer());
        await ctx.sock.sendMessage(ctx.from, { sticker: out }, { quoted: ctx.msg });
      } catch (e) {
        console.error(e);
        await ctx.reply(media.type === "videoMessage" ? "❌ Could not convert this video (keep it under ~8 seconds)." : "❌ Could not create the sticker.");
      }
    },
  },
  {
    name: "toimg", aliases: ["toimage"], category: "tools", desc: "Sticker -> image (reply to a sticker)",
    run: async (ctx) => {
      const media = await getMedia(ctx, ["stickerMessage"]);
      if (!media) return ctx.reply(`Reply to a sticker with ${ctx.cfg.PREFIX}toimg`);
      try {
        const png = await require("sharp")(media.buffer).png().toBuffer();
        await ctx.sock.sendMessage(ctx.from, { image: png, caption: ctx.cfg.FOOTER }, { quoted: ctx.msg });
      } catch (e) { await ctx.reply("❌ Could not convert (animated stickers are not supported)."); }
    },
  },
  {
    name: "take", aliases: ["steal", "wm"], category: "tools", desc: "Re-pack a sticker: .take Pack | Author (reply to a sticker)",
    run: async (ctx) => {
      const media = await getMedia(ctx, ["stickerMessage"]);
      if (!media) return ctx.reply(`Reply to a sticker with ${ctx.cfg.PREFIX}take My Pack | My Name`);
      const [pack, author] = ctx.text.replace(/^\S+\s*/, "").split("|").map((x) => x.trim());
      try {
        const { Sticker, StickerTypes } = require("wa-sticker-formatter");
        const out = await new Sticker(media.buffer, { pack: pack || ctx.cfg.STICKER_PACK, author: author || ctx.cfg.BOT_NAME, type: StickerTypes.FULL, quality: 70 }).toBuffer();
        await ctx.sock.sendMessage(ctx.from, { sticker: out }, { quoted: ctx.msg });
      } catch (e) { await ctx.reply("❌ Could not re-pack that sticker."); }
    },
  },
];
