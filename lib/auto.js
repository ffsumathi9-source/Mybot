// Automatic features that work on every incoming message / status (no command needed).
const voices = require("./voices");

const EMOJIS = ["❤️", "😂", "👍", "🔥", "😍", "🥰", "😎", "🎉", "💯", "🙏", "😊", "✨", "🤩", "💙", "🌟", "😁"];
const STATUS_EMOJIS = ["❤️", "😍", "🔥", "💯", "🥰", "😎", "✨", "👏", "💙", "🤩"];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// "at most once per <ms> for this key" helper
function cooldown(map, key, ms) {
  const now = Date.now();
  if (now - (map.get(key) || 0) < ms) return false;
  map.set(key, now);
  if (map.size > 500) map.delete(map.keys().next().value);
  return true;
}

// Fake "typing..." / "recording audio..." shown in the chat that just messaged you
function fakePresence(bot, from) {
  const type = bot.cfg.FAKE_RECORDING ? "recording" : bot.cfg.FAKE_TYPING ? "composing" : null;
  if (!type) return;
  const { sock, timers } = bot;
  sock.sendPresenceUpdate(type, from).catch(() => {});
  clearTimeout(timers.get(from));
  timers.set(from, setTimeout(() => { sock.sendPresenceUpdate("paused", from).catch(() => {}); timers.delete(from); }, 7000));
  if (timers.size > 200) timers.delete(timers.keys().next().value);
}

async function onIncoming(bot, { msg, from, text, isCommand, isSelfChat }) {
  const { cfg, sock } = bot;
  const mine = msg.key.fromMe;

  if (!mine) {
    if (cfg.AUTO_READ) sock.readMessages([msg.key]).catch(() => {});
    fakePresence(bot, from);
    if (cfg.AUTO_REACT && cooldown(bot.lastReact, from, 4000)) {
      sock.sendMessage(from, { react: { text: pick(EMOJIS), key: msg.key } }).catch(() => {});
    }
  }

  // auto voice: reply to someone's message when it matches a voice trigger
  if (cfg.AUTO_VOICE && !isCommand && (!mine || isSelfChat) && text) {
    const v = voices.find(text);
    if (v && cooldown(bot.lastVoice, from, 8000)) {
      await sock.sendMessage(from, { audio: v.buffer, mimetype: v.mimetype, ptt: true }, { quoted: msg }).catch((e) => console.error("voice send failed:", e.message));
    }
  }
}

// Status: mark as seen and/or react with a random emoji
async function onStatus(bot, msg) {
  const { cfg, sock } = bot;
  if (!(cfg.AUTO_STATUS_SEEN || cfg.AUTO_STATUS_REACT)) return;
  await sock.readMessages([msg.key]).catch(() => {});
  if (cfg.AUTO_STATUS_REACT && !msg.key.fromMe && msg.key.participant) {
    await sock
      .sendMessage("status@broadcast", { react: { text: pick(STATUS_EMOJIS), key: msg.key } }, { statusJidList: [msg.key.participant] })
      .catch(() => {});
  }
}

// Auto reply: keyword -> answer, private chats only, one answer per chat every 30 s
async function autoReply(bot, { msg, from, text, isGroup, isCommand }) {
  if (!bot.cfg.AUTO_REPLY || isGroup || msg.key.fromMe || isCommand || !text) return;
  const rules = bot.store.data.autoreplies || [];
  if (!rules.length) return;
  const low = text.toLowerCase().trim();
  const hit = rules.find((r) => low === r.k) || rules.find((r) => low.includes(r.k));
  if (!hit || !cooldown(bot.lastAuto, from, 30000)) return;
  await bot.sock.sendMessage(from, { text: hit.v }, { quoted: msg });
}

// AFK: while you are away, people who message you privately (or @mention you in a group) get one polite answer
const { formatUptime, numberOf } = require("./utils");
async function afk(bot, { msg, from, isGroup, mentioned, quoted }) {
  const a = bot.store.data.afk;
  if (!a || msg.key.fromMe) return;
  const pinged = mentioned.some((j) => numberOf(j) === bot.number) || (quoted && numberOf(quoted.sender || "") === bot.number);
  if (isGroup && !pinged) return;
  if (!cooldown(bot.afkReplied, from, 2 * 3600 * 1000)) return;
  const since = formatUptime((Date.now() - a.since) / 1000).split(" ").slice(0, 2).join(" ");
  await bot.sock.sendMessage(from, { text: `💤 *I'm away right now*${a.reason ? `\n📝 ${a.reason}` : ""}\n⏱️ Since ${since} ago\n\nI'll reply when I'm back.` }, { quoted: msg });
}

module.exports = { onIncoming, onStatus, afk, autoReply };
