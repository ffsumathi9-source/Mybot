const fs = require("fs");
const os = require("os");
const path = require("path");
const { pipeline } = require("stream/promises");
const pino = require("pino");
const { downloadMediaMessage, normalizeMessageContent, getContentType } = require("./baileys").get();

// Get media from the command message itself or from the message it replies to.
async function getMedia({ sock, msg, quoted, from }, kinds) {
  let target = null, type = null;
  const own = normalizeMessageContent(msg.message);
  const ownType = getContentType(own);
  if (kinds.includes(ownType)) {
    target = msg; type = ownType;
  } else if (quoted) {
    const qType = getContentType(quoted.message);
    if (kinds.includes(qType)) {
      type = qType;
      target = { key: { remoteJid: from, id: quoted.id, participant: quoted.sender }, message: quoted.message };
    }
  }
  if (!target) return null;
  const buffer = await downloadMediaMessage(target, "buffer", {}, { logger: pino({ level: "silent" }) });
  return { type, buffer };
}

const logger = pino({ level: "silent" });

// Download media from a full WhatsApp message object.
async function downloadFrom(sock, waMsg, kinds) {
  const content = normalizeMessageContent(waMsg.message);
  const type = getContentType(content || {});
  if (!content || !kinds.includes(type)) return null;
  const buffer = await downloadMediaMessage({ key: waMsg.key, message: content }, "buffer", {}, { logger });
  return { type, buffer, content: content[type] };
}

const toNum = (v) => (v == null ? 0 : typeof v === "number" ? v : typeof v.toNumber === "function" ? v.toNumber() : Number(v) || 0);

// Download media straight to a temp FILE (no big buffers in memory - a video can be tens of MB).
async function downloadToFile(sock, waMsg, kinds, maxMB) {
  const content = normalizeMessageContent(waMsg.message);
  const type = getContentType(content || {});
  if (!content || !kinds.includes(type)) return null;
  const size = toNum(content[type].fileLength);
  if (size && size > maxMB * 1048576) throw new Error(`TOO_BIG:${Math.round(size / 1048576)}`);
  // no reuploadRequest on purpose: expired media is reported instead of asking the phone to re-upload it
  const stream = await downloadMediaMessage({ key: waMsg.key, message: content }, "stream", {}, { logger });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sv-"));
  const cleanup = () => fs.rmSync(dir, { recursive: true, force: true });
  const file = path.join(dir, "media" + (type === "videoMessage" ? ".mp4" : type === "audioMessage" ? ".ogg" : ".jpg"));
  try { await pipeline(stream, fs.createWriteStream(file)); } catch (e) { cleanup(); throw e; }
  return { type, file, content: content[type], cleanup };
}

// Find the ORIGINAL message that a reply points to: our saved copy first (it has the full media keys),
// otherwise the copy WhatsApp put inside the reply.
function resolveQuoted(bot, quoted, from) {
  if (!quoted) return null;
  const saved = bot.keep.get(quoted.id) || bot.cache.get(quoted.id);
  if (saved) return saved;
  return { key: { remoteJid: from, id: quoted.id, participant: quoted.sender }, message: quoted.message };
}

// Send downloaded media (image / video / audio) to a chat.
async function sendMedia(sock, jid, media, caption) {
  const { type, content } = media;
  const buffer = media.file ? { url: media.file } : media.buffer; // a file path is streamed, never loaded whole
  if (type === "imageMessage") return sock.sendMessage(jid, { image: buffer, caption });
  if (type === "videoMessage")
    return sock.sendMessage(jid, { video: buffer, caption, mimetype: content.mimetype || "video/mp4", gifPlayback: !!content.gifPlayback });
  if (type === "audioMessage") {
    if (caption) await sock.sendMessage(jid, { text: caption });
    return sock.sendMessage(jid, { audio: buffer, mimetype: content.mimetype || "audio/mp4", ptt: !!content.ptt });
  }
}

module.exports = { getMedia, downloadFrom, downloadToFile, resolveQuoted, sendMedia };
