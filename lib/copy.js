// Re-send a photo/video/voice that WhatsApp already holds, WITHOUT downloading and uploading it again.
// This is how WhatsApp's own "Forward" works - no upload step, so it also works for big videos.
const { generateForwardMessageContent, generateMessageID, getContentType } = require("./baileys").get();

const MEDIA = ["imageMessage", "videoMessage", "audioMessage"];

async function forwardMedia(bot, jid, waMsg, caption, { stripViewOnce = true } = {}) {
  const content = generateForwardMessageContent(waMsg, true);
  const key = getContentType(content);
  if (!MEDIA.includes(key)) throw new Error("not a photo/video/voice");
  const m = content[key];
  m.contextInfo = {}; // no "Forwarded" label, no link back to the original chat
  if (stripViewOnce) m.viewOnce = false;
  if (key !== "audioMessage" && caption !== undefined) m.caption = caption;
  if (key === "audioMessage" && caption) await bot.sock.sendMessage(jid, { text: caption });
  const messageId = generateMessageID();
  await bot.sock.relayMessage(jid, content, { messageId });
  bot.sent.set(messageId, content);
  bot.sentDirty = true; // so WhatsApp can ask for a re-send if the phone could not decrypt it
  if (bot.sent.size > 500) bot.sent.delete(bot.sent.keys().next().value);
  return { type: key };
}
module.exports = { forwardMedia };
