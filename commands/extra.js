// v9 extras: universal .dl, YouTube search, AI image reading, audio converters, short links, server info, coin tools.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFile } = require("child_process");
const { getMedia } = require("../lib/media");
const { runHeavy } = require("../lib/heavy");
const ytdlp = require("../lib/ytdlp");
const ai = require("../lib/ai");
const { formatUptime } = require("../lib/utils");

function ffmpeg(args, timeoutMs = 120000) {
  return new Promise((resolve, reject) => {
    execFile("ffmpeg", ["-y", "-loglevel", "error", ...args], { timeout: timeoutMs }, (err, _o, stderr) => {
      if (err) reject(new Error((stderr || err.message).split("\n").filter(Boolean).pop() || "ffmpeg failed"));
      else resolve();
    });
  });
}

// convert a media buffer with ffmpeg through a temp folder (cleaned up afterwards)
async function convert(buffer, inExt, outExt, outArgs) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cv-"));
  try {
    const inp = path.join(dir, "in" + inExt), out = path.join(dir, "out" + outExt);
    fs.writeFileSync(inp, buffer);
    await ffmpeg(["-i", inp, "-vn", ...outArgs, out]);
    return fs.readFileSync(out);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

module.exports = [
  {
    name: "dl", aliases: ["download", "get"], category: "download", desc: "Download from any supported link (TikTok, Facebook, Instagram, X, YouTube video)", timeoutSec: 3600,
    run: async (ctx) => {
      const link = ctx.args[0] || "";
      if (!/^https?:\/\//i.test(link)) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}dl <link>\nFor songs use ${ctx.cfg.PREFIX}song <name>`);
      const cmd = ctx.commands.get("ytmp4");
      return cmd.run(ctx);
    },
  },
  {
    name: "ytsearch", aliases: ["yts", "ysearch"], category: "download", desc: "Search YouTube: .ytsearch <words> (then .song <link> or .ytmp4 <link>)", timeoutSec: 90,
    run: async ({ args, reply, cfg }) => {
      const q = args.join(" ").trim();
      if (!q) return reply(`Usage: ${cfg.PREFIX}ytsearch <what to search>`);
      let list;
      try { list = await ytdlp.search(q, 6); } catch (e) { return reply("❌ Search failed: " + e.message.slice(0, 150)); }
      if (!list.length) return reply("❌ Nothing found.");
      const P = cfg.PREFIX;
      const text = `🔎 *YouTube: ${q}*\n\n` + list.map((x, i) => `*${i + 1}.* ${x.title}\n   ${x.channel ? "👤 " + x.channel + "  " : ""}${x.duration ? "⏱️ " + x.duration : ""}\n   🔗 ${x.url}`).join("\n\n") + `\n\n🎵 ${P}song <link>   🎬 ${P}ytmp4 <link>\n\n${cfg.FOOTER}`;
      await reply(text);
    },
  },
  {
    name: "vision", aliases: ["see", "imgai", "describe"], category: "ai", desc: "AI looks at a picture: reply to an image with .vision <question>", timeoutSec: 120,
    run: async (ctx) => {
      const media = await getMedia(ctx, ["imageMessage"]);
      if (!media) return ctx.reply(`Reply to a picture with ${ctx.cfg.PREFIX}vision <your question> (or send a picture with that caption).`);
      if (media.buffer.length > 4.5 * 1024 * 1024) return ctx.reply("❌ Picture is too big for the AI (max ~4 MB).");
      let data = media.buffer;
      try { data = await require("sharp")(media.buffer).resize({ width: 1568, height: 1568, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer(); } catch (e) { return ctx.reply("❌ Could not read this picture."); }
      const q = ctx.args.join(" ").trim() || "Describe this picture. If it contains text, write the text out.";
      const r = await ai.ask(ctx.bot, {
        system: "You are a helpful WhatsApp assistant. Reply in the same language as the user's question (Sinhala, Tamil or English). Keep it short and clear.",
        prompt: q, maxTokens: 700, image: { mediaType: "image/jpeg", data: data.toString("base64") },
      });
      await ctx.reply(r.error || "👁️ " + r.text);
    },
  },
  {
    name: "tomp3", aliases: ["toaudio", "extractaudio"], category: "tools", desc: "Video -> MP3 (reply to a video)", timeoutSec: 180,
    run: async (ctx) => {
      const media = await getMedia(ctx, ["videoMessage", "audioMessage"]);
      if (!media) return ctx.reply(`Reply to a video with ${ctx.cfg.PREFIX}tomp3`);
      if (media.buffer.length > 40 * 1048576) return ctx.reply("❌ File is too big (max 40 MB).");
      try {
        const mp3 = await runHeavy(() => convert(media.buffer, media.type === "videoMessage" ? ".mp4" : ".ogg", ".mp3", ["-acodec", "libmp3lame", "-b:a", "128k"]));
        await ctx.sock.sendMessage(ctx.from, { audio: mp3, mimetype: "audio/mpeg", fileName: "audio.mp3" }, { quoted: ctx.msg });
      } catch (e) { console.error("tomp3:", e.message); await ctx.reply("❌ Could not convert this file."); }
    },
  },
  {
    name: "toptt", aliases: ["tovoice", "tovn"], category: "tools", desc: "Audio/video -> voice note (reply to it)", timeoutSec: 180,
    run: async (ctx) => {
      const media = await getMedia(ctx, ["videoMessage", "audioMessage"]);
      if (!media) return ctx.reply(`Reply to an audio or video with ${ctx.cfg.PREFIX}toptt`);
      if (media.buffer.length > 40 * 1048576) return ctx.reply("❌ File is too big (max 40 MB).");
      try {
        const ogg = await runHeavy(() => convert(media.buffer, media.type === "videoMessage" ? ".mp4" : ".ogg", ".ogg", ["-c:a", "libopus", "-b:a", "48k", "-ac", "1", "-ar", "48000"]));
        await ctx.sock.sendMessage(ctx.from, { audio: ogg, mimetype: "audio/ogg; codecs=opus", ptt: true }, { quoted: ctx.msg });
      } catch (e) { console.error("toptt:", e.message); await ctx.reply("❌ Could not convert this file."); }
    },
  },
  {
    name: "shorturl", aliases: ["short", "shorten"], category: "tools", desc: "Make a short link: .shorturl <link>", timeoutSec: 30,
    run: async ({ args, reply, cfg }) => {
      const u = args[0] || "";
      if (!/^https?:\/\/\S+$/i.test(u)) return reply(`Usage: ${cfg.PREFIX}shorturl <link>`);
      try {
        const r = await fetch("https://is.gd/create.php?format=simple&url=" + encodeURIComponent(u), { signal: AbortSignal.timeout(10000) });
        const t = (await r.text()).trim();
        if (!r.ok || !/^https?:\/\//.test(t)) return reply("❌ Could not shorten that link.");
        await reply("🔗 " + t);
      } catch (e) { await reply("❌ The link service did not answer. Try again later."); }
    },
  },
  {
    name: "sysinfo", aliases: ["server", "stats"], category: "main", desc: "Server memory / uptime / how many bots are online", timeoutSec: 20,
    run: async ({ reply, cfg, bot }) => {
      const manager = require("../lib/manager");
      const sum = manager.summary();
      const mem = Math.round(process.memoryUsage().rss / 1048576);
      const heavy = require("../lib/heavy").state();
      const lim = require("../lib/watchdog").limitMB();
      await reply(`🖥️ *Server*\n\n🤖 Bots online : ${sum.online}/${sum.total} (max ${sum.max})\n🧠 Memory      : ${mem} MB${lim ? " / " + lim + " MB" : ""}\n⏱️ Process up  : ${formatUptime(process.uptime())}\n📡 This bot up : ${formatUptime((Date.now() - bot.startedAt) / 1000)}\n📦 Heavy jobs  : ${heavy.active}/${heavy.max} running, ${heavy.waiting} waiting\n⚙️ Node ${process.version}\n\n${cfg.FOOTER}`);
    },
  },
  {
    name: "tagadmins", aliases: ["calladmins"], category: "group", desc: "Mention only the group admins (e.g. to report something)", timeoutSec: 30,
    run: async (ctx) => {
      if (!ctx.isGroup) return ctx.reply("❌ This command only works in groups.");
      const info = await ctx.groupInfo();
      const admins = info.meta.participants.filter((p) => p.admin).map((p) => p.id);
      if (!admins.length) return ctx.reply("❌ No admins found.");
      const note = ctx.args.join(" ").trim();
      await ctx.sock.sendMessage(ctx.from, { text: `🛡️ *Admins*${note ? "\n📝 " + note : ""}\n\n` + admins.map((j) => "@" + j.split("@")[0].split(":")[0]).join("\n"), mentions: admins }, { quoted: ctx.msg });
    },
  },
];
