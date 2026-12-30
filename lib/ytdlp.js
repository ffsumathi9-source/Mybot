// Thin wrapper around the yt-dlp binary (installed in the Docker image).
const { execFile } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const BIN = process.env.YTDLP_PATH || "yt-dlp";
const MAX_MB = Number(process.env.MAX_DOWNLOAD_MB || 64);
// ---- long videos (YouTube / Facebook ... up to about 3 hours) ----
const MAX_VIDEO_MB = Number(process.env.MAX_VIDEO_MB || 1500);        // WhatsApp allows up to 2 GB per file
const MAX_VIDEO_MIN = Number(process.env.MAX_VIDEO_MINUTES || 200);   // longest video accepted (minutes)
// rough size of a YouTube mp4 (video + audio) per quality, in kbit/s
const KBPS = { 720: 2000, 480: 1000, 360: 600, 240: 300, 144: 150 };
// Only these sites are accepted (stops people from making the server fetch random/internal URLs)
const HOSTS = [
  "youtube.com", "youtu.be", "tiktok.com", "facebook.com", "fb.watch", "fb.com",
  "instagram.com", "twitter.com", "x.com",
];

function allowedUrl(u) {
  try {
    const x = new URL(u);
    if (!/^https?:$/.test(x.protocol)) return false;
    const h = x.hostname.toLowerCase();
    return HOSTS.some((d) => h === d || h.endsWith("." + d));
  } catch (e) {
    return false;
  }
}

// quality that keeps the file under MAX_VIDEO_MB for this duration (longer video = lower quality)
function pickHeight(durationSec) {
  if (!durationSec) return 360; // unknown length: be careful
  const budgetKbps = (MAX_VIDEO_MB * 8 * 1024) / durationSec; // kbit/s we can afford
  for (const h of [720, 480, 360, 240, 144]) if (KBPS[h] <= budgetKbps * 0.8) return h;
  return 144;
}

function buildArgs(target, audio, outTemplate, { height = 0 } = {}) {
  const long = !audio && height > 0;
  const a = ["--no-playlist", "--no-warnings", "--socket-timeout", "30", "--max-filesize", (long ? MAX_VIDEO_MB : MAX_MB) + "M", "-o", outTemplate];
  if (process.env.YTDLP_COOKIES && fs.existsSync(process.env.YTDLP_COOKIES)) a.push("--cookies", process.env.YTDLP_COOKIES);
  if (audio) a.push("-x", "--audio-format", "mp3", "--audio-quality", "128K", "--write-thumbnail", "--convert-thumbnails", "jpg", "--write-info-json");
  else if (long) {
    const H = height;
    a.push("--match-filter", "!is_live", "--concurrent-fragments", "3",
      "-f", `bv*[height<=?${H}][vcodec^=avc1][ext=mp4]+ba[ext=m4a]/bv*[height<=?${H}][ext=mp4]+ba[ext=m4a]/b[height<=?${H}][ext=mp4]/b[height<=?${H}]/w`,
      "--merge-output-format", "mp4");
  }
  else a.push("-f", "bv*[height<=720][ext=mp4]+ba[ext=m4a]/b[height<=720][ext=mp4]/b[height<=720]/b", "--merge-output-format", "mp4");
  a.push("--", target); // "--" so a link can never be read as an option
  return a;
}

function run(args, timeoutMs = 240000) {
  return new Promise((resolve, reject) => {
    execFile(BIN, args, { timeout: timeoutMs, maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (!err) return resolve(stdout);
      const last = (stderr || err.message).split("\n").map((l) => l.trim()).filter(Boolean).pop() || "unknown error";
      reject(new Error(last));
    });
  });
}

// ask yt-dlp for the video length only (no download)
async function probeDuration(target) {
  const a = ["--no-playlist", "--no-warnings", "--socket-timeout", "30", "--skip-download", "--print", "%(duration)s"];
  if (process.env.YTDLP_COOKIES && fs.existsSync(process.env.YTDLP_COOKIES)) a.push("--cookies", process.env.YTDLP_COOKIES);
  a.push("--", target);
  try { const n = Number(String(await run(a, 90000)).trim().split("\n")[0]); return n > 0 ? n : 0; } catch (e) { return 0; }
}

// onStart({ duration, height }) is called once the length is known, before the real download begins
async function download(target, { audio = false, onStart } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dl-"));
  const cleanup = () => fs.rmSync(dir, { recursive: true, force: true });
  try {
    let height = 0, limitMB = MAX_MB, timeoutMs = 240000;
    if (!audio) {
      const duration = await probeDuration(target);
      if (duration > MAX_VIDEO_MIN * 60) throw new Error(`Video is too long (${Math.round(duration / 60)} min). Maximum is ${MAX_VIDEO_MIN} minutes.`);
      height = pickHeight(duration); limitMB = MAX_VIDEO_MB; timeoutMs = 35 * 60 * 1000;
      if (onStart) { try { await onStart({ duration, height }); } catch (e) {} }
    }
    await run(buildArgs(target, audio, path.join(dir, "%(title).80B.%(ext)s"), { height }), timeoutMs);
    const all = fs.readdirSync(dir).map((f) => ({ f, size: fs.statSync(path.join(dir, f)).size }));
    const isExtra = (f) => /\.(jpe?g|png|webp|json|part|ytdl)$/i.test(f);
    const files = all.filter((x) => !isExtra(x.f)).sort((a, b) => b.size - a.size); // the media file itself
    if (!files.length) throw new Error("Nothing was downloaded (file too big or not available).");
    if (files[0].size > limitMB * 1024 * 1024) throw new Error(`File is bigger than ${limitMB} MB.`);
    const thumbName = all.find((x) => /\.(jpe?g|png|webp)$/i.test(x.f));
    let info = null;
    try { const j = all.find((x) => /\.info\.json$/i.test(x.f)); if (j) info = JSON.parse(fs.readFileSync(path.join(dir, j.f), "utf8")); } catch (e) {}
    return {
      file: path.join(dir, files[0].f), size: files[0].size, cleanup,
      title: (info && info.title) || path.parse(files[0].f).name,
      thumb: thumbName ? path.join(dir, thumbName.f) : null,
      info: info && { artist: info.artist || info.uploader || info.channel || "", duration: info.duration || 0, url: info.webpage_url || "", source: info.extractor_key || "" },
    };
  } catch (e) {
    cleanup();
    throw e;
  }
}

// search YouTube by name (no download): returns [{ title, id, duration, channel, url }]
async function search(query, n = 5) {
  const a = ["--no-warnings", "--socket-timeout", "30", "--flat-playlist", "--skip-download", "--print", "%(title)s\t%(id)s\t%(duration_string)s\t%(channel)s"];
  if (process.env.YTDLP_COOKIES && fs.existsSync(process.env.YTDLP_COOKIES)) a.push("--cookies", process.env.YTDLP_COOKIES);
  a.push("--", `ytsearch${Math.min(Math.max(n, 1), 10)}:${query}`);
  const out = await run(a, 60000);
  return String(out).split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
    const [title, id, duration, channel] = l.split("\t");
    return { title, id, duration: duration && duration !== "NA" ? duration : "", channel: channel && channel !== "NA" ? channel : "", url: "https://youtu.be/" + id };
  }).filter((x) => x.id && x.id !== "NA");
}

module.exports = { download, allowedUrl, buildArgs, search, MAX_MB, MAX_VIDEO_MB };
