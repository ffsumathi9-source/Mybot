const { tsOf } = require("./utils");
const MAX_AGE = Number(process.env.MAX_MESSAGE_AGE_SEC || 300);

// Decide whether an incoming WhatsApp message should be handled.
//  - "notify"  = a live message
//  - "append"  = messages typed on YOUR phone and synced to the bot (only accepted when fromMe)
//  - our own echoes and old backlog (delivered late after a reconnect) are ignored
function shouldProcess(bot, msg, type) {
  if (!msg || !msg.key) return false;
  if (type !== "notify" && !(type === "append" && msg.key.fromMe)) return false;
  if (msg.key.id && bot.sent.has(msg.key.id)) return false;
  const ts = tsOf(msg.messageTimestamp);
  const limit = msg.key.remoteJid === "status@broadcast" ? 86400 : MAX_AGE;
  if (ts && Date.now() / 1000 - ts > limit) return false;
  return true;
}
module.exports = { shouldProcess };
