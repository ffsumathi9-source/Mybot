const { normalizeMessageContent } = require("./baileys").get();
const commands = require("./commands");
const stats = require("./stats");
const { numberOf } = require("./utils");
const { isAdminOf } = require("./group");
const auto = require("./auto");
const self = require("./self");
const { withTimeout } = require("./utils");
const MAX_RUNNING = Number(process.env.MAX_CONCURRENT_COMMANDS || 8);

const LINK_RE = /chat\.whatsapp\.com\/[A-Za-z0-9]{10,}/i;

function remember(bot, msg) {
  if (!msg.key.id) return;
  bot.cache.set(msg.key.id, msg);
  if (bot.cache.size > 400) bot.cache.delete(bot.cache.keys().next().value);
}

// statuses and view-once messages are kept longer (for .send and .vv)
function keep(bot, msg) {
  if (!msg.key.id) return;
  bot.keep.set(msg.key.id, msg);
  if (bot.keep.size > 200) bot.keep.delete(bot.keep.keys().next().value);
}
// view-once media vanishes from WhatsApp's servers once it was opened, so grab a copy the moment it arrives
const VO_BUF_MAX = 6, VO_MB = 25;
async function grabViewOnce(bot, msg) {
  try {
    const B = require("./baileys").get();
    const content = B.normalizeMessageContent(msg.message);
    const type = B.getContentType(content || {});
    if (!["imageMessage", "videoMessage", "audioMessage"].includes(type)) return;
    const len = Number(content[type].fileLength || 0);
    if (len > VO_MB * 1048576) return;
    const buffer = await B.downloadMediaMessage({ key: msg.key, message: content }, "buffer", {}, { logger: require("pino")({ level: "silent" }) });
    msg.__buf = { type, buffer, content: content[type] };
    const held = [...bot.keep.values()].filter((m) => m.__buf);
    while (held.length > VO_BUF_MAX) delete held.shift().__buf; // keep memory small
  } catch (e) { /* too late / not available: .vv will explain */ }
}
const isViewOnce = (raw, m) =>
  !!(raw.viewOnceMessage || raw.viewOnceMessageV2 || raw.viewOnceMessageV2Extension ||
    m?.imageMessage?.viewOnce || m?.videoMessage?.viewOnce || m?.audioMessage?.viewOnce);

async function onRevoke(bot, proto, revokeMsg) {
  if (!bot.cfg.ANTI_DELETE) return;
  if (revokeMsg?.key?.fromMe) return; // you (or the bot) deleted it - nothing to report
  if (bot.selfDeleted.has(proto.key?.id)) return;
  const orig = bot.cache.get(proto.key?.id);
  if (!orig || orig.key.fromMe) return;
  const me = self.selfJid(bot);
  const who = orig.key.participant || orig.key.remoteJid;
  await bot.sock.sendMessage(me, {
    text: `🗑️ *Deleted message*\nFrom: @${numberOf(who)}\nIn: ${orig.key.remoteJid.endsWith("@g.us") ? "a group" : "private chat"}`,
    mentions: [who],
  });
  await bot.sock.sendMessage(me, { forward: orig });
}

async function handleMessage(bot, msg) {
  const { sock, cfg, store } = bot;
  if (!msg.message) return;
  const from = msg.key.remoteJid;

  if (from === "status@broadcast") { keep(bot, msg); return auto.onStatus(bot, msg); }
  // the same message can be delivered twice (WhatsApp retries) - handle it once
  if (msg.key.id) {
    if (bot.seen.has(msg.key.id)) return;
    bot.seen.add(msg.key.id);
    if (bot.seen.size > 800) bot.seen.delete(bot.seen.values().next().value);
  }
  remember(bot, msg);
  self.learn(bot, from, msg.key.remoteJidAlt);

  const m = normalizeMessageContent(msg.message);
  if (!m) return;
  if (isViewOnce(msg.message, m)) {
    if (process.env.DEBUG_LOG) { const t = Object.keys(m).find((k) => /Message$/.test(k) && m[k] && typeof m[k] === "object"); console.log(`[${bot.number}] VIEW-ONCE seen: ${t} mediaKeyBytes=${m[t]?.mediaKey?.length || 0} hasUrl=${!!(m[t]?.url || m[t]?.directPath)}`); }
    msg.__viewOnce = true; keep(bot, msg); if (!msg.key.fromMe) grabViewOnce(bot, msg); }
  if (m.protocolMessage && m.protocolMessage.type === 0) return onRevoke(bot, m.protocolMessage, msg);

  const text =
    m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption || m.videoMessage?.caption || "";
  const isGroup = from.endsWith("@g.us");
  const sender = msg.key.fromMe ? sock.user.id : msg.key.participant || from;
  const isOwner = !!(msg.key.fromMe || numberOf(sender) === bot.number);

  const ci = m.extendedTextMessage?.contextInfo || m.imageMessage?.contextInfo || m.videoMessage?.contextInfo;
  const mentioned = ci?.mentionedJid || [];
  const quoted = ci?.quotedMessage
    ? { id: ci.stanzaId, sender: ci.participant, message: normalizeMessageContent(ci.quotedMessage) }
    : null;
  const targets = [...new Set([...mentioned, quoted?.sender].filter(Boolean))];

  const groupInfo = async () => {
    const meta = await sock.groupMetadata(from);
    const senderIsAdmin = isAdminOf(meta, sender);
    const isBotAdmin = [sock.user.id, sock.user.lid].filter(Boolean).some((j) => isAdminOf(meta, j));
    return { meta, senderIsAdmin, isAdmin: isOwner || senderIsAdmin, isBotAdmin };
  };
  const reply = (t) => sock.sendMessage(from, { text: t }, { quoted: msg });

  // antilink
  if (isGroup && !msg.key.fromMe && LINK_RE.test(text) && store.group(from).antilink) {
    try {
      const info = await groupInfo();
      if (info.isBotAdmin && !info.senderIsAdmin && !isOwner) {
        await sock.sendMessage(from, { delete: msg.key });
        await sock.sendMessage(from, { text: `⚠️ @${numberOf(sender)} group links are not allowed here.`, mentions: [sender] });
      }
    } catch (e) {}
    return;
  }

  // bad-word filter (each group chooses its own words with .badword)
  if (isGroup && !msg.key.fromMe && text) {
    const g = store.group(from);
    if (g.antibadword && g.badwords && g.badwords.length) {
      const low = text.toLowerCase();
      if (g.badwords.some((w) => low.includes(w))) {
        try {
          const info = await groupInfo();
          if (info.isBotAdmin && !info.senderIsAdmin && !isOwner) {
            await sock.sendMessage(from, { delete: msg.key });
            await sock.sendMessage(from, { text: `⚠️ @${numberOf(sender)} please keep the chat clean.`, mentions: [sender] });
          }
        } catch (e) {}
        return;
      }
    }
  }

  // anti-spam: 8+ messages from one person within 10 seconds
  if (isGroup && !msg.key.fromMe && store.group(from).antispam) {
    const k = from + "|" + sender, now = Date.now();
    const arr = (bot.spam.get(k) || []).filter((t) => now - t < 10000);
    arr.push(now);
    bot.spam.set(k, arr);
    if (bot.spam.size > 2000) bot.spam.delete(bot.spam.keys().next().value);
    if (arr.length >= 8) {
      try {
        const info = await groupInfo();
        if (info.isBotAdmin && !info.senderIsAdmin && !isOwner) {
          await sock.sendMessage(from, { delete: msg.key });
          if (arr.length === 8) await sock.sendMessage(from, { text: `🛑 @${numberOf(sender)} slow down - no spamming please.`, mentions: [sender] });
        }
      } catch (e) {}
      return;
    }
  }

  const isCommand = text.startsWith(cfg.PREFIX);
  const banned = store.isBanned(numberOf(sender)) && !isOwner;
  if (!banned) {
    await auto.onIncoming(bot, { msg, from, text, isCommand, isSelfChat: self.isSelfChat(bot, from) });
    if (!isCommand) {
      await auto.afk(bot, { msg, from, isGroup, mentioned, quoted }).catch(() => {});
      await auto.autoReply(bot, { msg, from, text, isGroup, isCommand }).catch(() => {});
    }
  }
  if (!isCommand) return;
  if (banned) return;
  if (cfg.MODE === "private" && !isOwner) return;

  const [name, ...args] = text.slice(cfg.PREFIX.length).trim().split(/\s+/);
  const cmd = commands.get((name || "").toLowerCase());
  if (!cmd) return;

  // protect the server: per-user rate limit and a cap on commands running at the same time
  if (!isOwner && !bot.limiter.allow(sender)) {
    if (Date.now() - (bot.warnedLimit.get(sender) || 0) > 60000) { bot.warnedLimit.set(sender, Date.now()); await reply("⏳ Slow down a little - too many commands.").catch(() => {}); }
    return;
  }
  if (bot.running >= MAX_RUNNING) return reply("⏳ The bot is busy right now. Try again in a moment.").catch(() => {});
  stats.data.commands++;
  bot.stats.commands++;
  console.log(`[${bot.number}] ▶ ${cfg.PREFIX}${cmd.name}${isGroup ? " (group)" : ""}${msg.key.fromMe ? "" : " (from " + numberOf(sender) + ")"}`);

  bot.running++;
  try {
    await withTimeout(cmd.run({ bot, cfg, store, sock, msg, from, sender, text, args, isOwner, isGroup, commands, reply, mentioned, quoted, targets, groupInfo }), (cmd.timeoutSec || 90) * 1000);
  } catch (e) {
    bot.stats.errors++;
    console.error(`[${bot.number}] error in command ${name}:`, e.message === "timeout" ? "timed out" : e);
    await reply(e.message === "timeout" ? "⌛ That took too long and was cancelled." : "❌ Something went wrong while running that command.").catch(() => {});
  } finally {
    bot.running--;
  }
}

async function onParticipants(bot, { id, participants, action }) {
  if (!bot.store.group(id).welcome || !["add", "remove"].includes(action)) return;
  try {
    const meta = await bot.sock.groupMetadata(id);
    for (const p of participants) {
      const jid = typeof p === "string" ? p : p.id;
      const custom = bot.store.group(id).welcomeText;
      const text =
        action === "add"
          ? (custom ? custom.replace(/\{name\}/g, "@" + numberOf(jid)).replace(/\{group\}/g, meta.subject) : `👋 Welcome @${numberOf(jid)} to *${meta.subject}*!\n\n${bot.cfg.FOOTER}`)
          : `👋 Goodbye @${numberOf(jid)}, take care!`;
      await bot.sock.sendMessage(id, { text, mentions: [jid] });
    }
  } catch (e) {}
}

module.exports = { handleMessage, onParticipants };
