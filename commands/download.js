const { download, allowedUrl, MAX_MB } = require("../lib/ytdlp");
const { runHeavy } = require("../lib/heavy");

const MAX_CONCURRENT = Number(process.env.MAX_CONCURRENT_DOWNLOADS || 2);
const COOLDOWN_MS = Number(process.env.DOWNLOAD_COOLDOWN_SEC || 20) * 1000;
const BLOCKED = /sign in|confirm you.re not a bot|cookies/i;
let active = 0;
const lastUse = new Map();

const e_busy = (m) => m === "busy";
function friendly(msg) {
  if (BLOCKED.test(msg))
    return "❌ YouTube blocked this server (it asks to 'confirm you're not a bot'). For songs use the song NAME (the bot then searches SoundCloud). TikTok / Facebook / Instagram links still work.";
  if (e_busy(msg)) return "⏳ The server is busy with other downloads. Try again in a minute.";
  if (/private|login required|not available|unavailable/i.test(msg)) return "❌ That video is private or not available.";
  return "❌ Download failed: " + msg.slice(0, 200);
}

// YouTube's oEmbed answers without the "are you a bot" check, so we can still learn a video's title
async function youtubeTitle(url) {
  try {
    const r = await fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(url), { signal: AbortSignal.timeout(8000) });
    return r.ok ? (await r.json()).title || null : null;
  } catch (e) { return null; }
}

function make(name, aliases, desc, audio) {
  return {
    name, aliases, category: "download", desc, timeoutSec: audio ? 300 : 3600,
    run: async (ctx) => {
      if (require("../lib/watchdog").underPressure()) return ctx.reply("⏳ The server is low on memory right now. Please try again in a minute.");
      const q = ctx.args.join(" ").trim();
      if (!q) return ctx.reply(audio ? `Usage: ${ctx.cfg.PREFIX}${name} <song name or YouTube link>` : `Usage: ${ctx.cfg.PREFIX}${name} <link>`);

      let target = q;
      if (!/^https?:\/\//i.test(q)) {
        if (!audio) return ctx.reply("❌ Please send a link.");
        target = "ytsearch1:" + q; // search YouTube by name
      } else if (!allowedUrl(q)) {
        return ctx.reply("❌ Unsupported link. Supported: YouTube, TikTok, Facebook, Instagram, X/Twitter.");
      }

      const who = ctx.sender;
      if (!ctx.isOwner) {
        const wait = (lastUse.get(who) || 0) + COOLDOWN_MS - Date.now();
        if (wait > 0) return ctx.reply(`⏳ Please wait ${Math.ceil(wait / 1000)}s before the next download.`);
      }
      if (active >= MAX_CONCURRENT) return ctx.reply("⏳ The bot is busy with other downloads. Try again in a minute.");

      active++;
      lastUse.set(who, Date.now());
      let result, fallback = false;
      try {
        await ctx.reply("⏳ Downloading...");
        try {
          const onStart = ({ duration, height }) => (duration > 900
            ? ctx.reply(`🎞️ Long video (${Math.round(duration / 60)} min) - downloading in ${height}p so it fits in WhatsApp. This can take several minutes, please wait...`)
            : null);
          result = await runHeavy(() => download(target, { audio, onStart }), { waitMs: 1800000 });
        } catch (e) {
          // YouTube blocks datacenter servers. For songs, find the same song on SoundCloud instead.
          if (!audio || !BLOCKED.test(e.message)) throw e;
          const title = target.startsWith("ytsearch1:") ? q : await youtubeTitle(q);
          if (!title) throw e;
          result = await runHeavy(() => download("scsearch1:" + title, { audio: true }));
          fallback = true;
        }
        if (audio) {
          // a "music card": cover picture + details, then the song itself
          const i = result.info || {};
          const dur = i.duration ? `${Math.floor(i.duration / 60)}:${String(Math.floor(i.duration % 60)).padStart(2, "0")}` : "";
          const card = `🎵 *${result.title}*${i.artist ? `\n👤 ${i.artist}` : ""}${dur ? `\n⏱️ ${dur}` : ""}${i.source ? `\n📻 ${i.source}${fallback ? " (YouTube blocked this server)" : ""}` : ""}${i.url ? `\n🔗 ${i.url}` : ""}\n\n${ctx.cfg.FOOTER}`;
          if (result.thumb) await ctx.sock.sendMessage(ctx.from, { image: { url: result.thumb }, caption: card }, { quoted: ctx.msg }).catch(() => ctx.reply(card));
          else await ctx.reply(card);
          await ctx.sock.sendMessage(ctx.from, { audio: { url: result.file }, mimetype: "audio/mpeg", fileName: result.title + ".mp3" }, { quoted: ctx.msg });
        } else {
          const caption = `🎬 ${result.title}\n\n${ctx.cfg.FOOTER}`;
          if (result.size > MAX_MB * 1024 * 1024)
            await ctx.sock.sendMessage(ctx.from, { document: { url: result.file }, mimetype: "video/mp4", fileName: result.title + ".mp4", caption }, { quoted: ctx.msg });
          else
            await ctx.sock.sendMessage(ctx.from, { video: { url: result.file }, mimetype: "video/mp4", caption }, { quoted: ctx.msg });
        }
      } catch (e) {
        console.error("download error:", e.message.slice(0, 160));
        await ctx.reply(friendly(e.message));
      } finally {
        active--;
        result?.cleanup();
      }
    },
  };
}

module.exports = [
  make("ytmp3", ["song", "play", "mp3"], `Song by name or YouTube link (max ${MAX_MB}MB)`, true),
  make("ytmp4", ["ytv", "yt", "video"], "YouTube video", false),
  make("tiktok", ["tt"], "TikTok video (no watermark when available)", false),
  make("facebook", ["fb"], "Facebook video", false),
  make("instagram", ["ig"], "Instagram reel/video", false),
  make("twitter", ["x", "tw"], "X/Twitter video", false),
];
