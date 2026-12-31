// Save other people's statuses / view-once media into YOUR OWN chat.
//   .statuses            -> list of recent statuses the bot has seen        .send 2  -> save #2
//   .vv                  -> list of recent view-once messages               .vv 1    -> save #1
//   (reply to a status / view-once with .send / .vv also works)
// Everything is answered in your own chat - nothing is sent to the other person's chat, and nothing is deleted
// there (set SAVE_CLEANUP=true if you still want the command message you typed in their chat to be removed).
const { downloadToFile, resolveQuoted, sendMedia } = require("../lib/media");
const { forwardMedia } = require("../lib/copy");
const { runHeavy } = require("../lib/heavy");
const { normalizeMessageContent, getContentType } = require("../lib/baileys").get();
const { numberOf, tsOf, formatUptime } = require("../lib/utils");
const { selfJid, isSelfChat } = require("../lib/self");

const MAX_SAVE_MB = Number(process.env.MAX_SAVE_MB || 40);
const CLEANUP = process.env.SAVE_CLEANUP === "true";
const KINDS = ["imageMessage", "videoMessage", "audioMessage"];

function listKept(bot, kind) {
  const out = [];
  for (const m of bot.keep.values()) {
    const isStatus = m.key.remoteJid === "status@broadcast";
    if (kind === "status" ? !isStatus || m.key.fromMe : !m.__viewOnce) continue;
    out.push(m);
  }
  return out.sort((a, b) => tsOf(b.messageTimestamp) - tsOf(a.messageTimestamp)).slice(0, 10);
}

function who(m) {
  const jid = m.key.participant || m.key.remoteJid || "";
  const alt = m.key.participantAlt || m.key.remoteJidAlt || "";
  const pn = [jid, alt].find((j) => j.endsWith("@s.whatsapp.net"));
  return pn ? "+" + numberOf(pn) : m.pushName || "a contact";
}

function describe(m) {
  const c = normalizeMessageContent(m.message) || {};
  const type = getContentType(c) || "";
  const icon = type === "imageMessage" ? "🖼️" : type === "videoMessage" ? "🎬" : type === "audioMessage" ? "🎙️" : "📝";
  const cap = (c[type] && c[type].caption) || c.conversation || (c.extendedTextMessage && c.extendedTextMessage.text) || "";
  const age = formatUptime(Math.max(0, Date.now() / 1000 - tsOf(m.messageTimestamp))).split(" ").slice(0, 2).join(" ");
  return `${icon} ${who(m)} • ${age} ago${cap ? " • " + String(cap).replace(/\s+/g, " ").slice(0, 28) : ""}`;
}

async function run(ctx, o) {
  if (!ctx.isOwner) return;
  const { sock, bot } = ctx;
  const P = ctx.cfg.PREFIX;
  // when the command was typed in your own chat, answer in THAT exact chat id (always valid); otherwise use the learned self-chat address
  const me = isSelfChat(bot, ctx.from) ? ctx.from : selfJid(bot);
  const tell = (text) => sock.sendMessage(me, { text });
  const cleanup = () => {
    if (!CLEANUP || isSelfChat(bot, ctx.from)) return;
    bot.selfDeleted.add(ctx.msg.key.id);
    return sock.sendMessage(ctx.from, { delete: ctx.msg.key }).catch(() => {});
  };

  // 1) which message?
  let orig = null;
  const n = parseInt(ctx.args[0], 10);
  if (ctx.quoted) orig = resolveQuoted(bot, ctx.quoted, ctx.from);
  else if (n && !o.listOnly) {
    orig = listKept(bot, o.kind)[n - 1];
    if (!orig) { await tell(`❌ There is no #${n}. Send *${P}${o.cmd}* to see the list.`); return; }
  } else {
    const list = listKept(bot, o.kind);
    await tell(list.length
      ? `${o.title}\n\n${list.map((m, i) => `${i + 1}. ${describe(m)}`).join("\n")}\n\nSave one: *${P}${o.pick} <number>*   (e.g. ${P}${o.pick} 1)\n_The bot only knows what arrived while it was online._`
      : o.empty);
    return cleanup();
  }

  // 2) save it into your own chat
  const head = `${o.label} • ${who(orig)}`;
  let media = null;
  try {
    const content = normalizeMessageContent(orig.message);
    const type = getContentType(content || {});
    if (type === "conversation" || type === "extendedTextMessage") {
      await tell(`${head}\n\n${content.conversation || content.extendedTextMessage?.text || ""}`);
    } else if (!KINDS.includes(type)) {
      await tell("❌ That message has no photo / video / voice I can save.");
    } else {
      const inner = content[type] || {};
      const caption = `${head}${inner.caption ? "\n\n" + inner.caption : ""}`;
      await runHeavy(async () => {
        if (o.forwardFirst) {
          // statuses stay on WhatsApp's servers for 24 h, so re-sending WhatsApp's own copy is the lightest way
          try {
            await forwardMedia(bot, me, orig, caption);
            bot.lastSave = { at: Date.now(), label: o.label, type, path: "forward", ok: true };
            return;
          } catch (e1) { console.error(`[${bot.number}] ${o.label}: forward failed (${e1.message}) - downloading instead`); }
        }
        // view-once media can disappear from WhatsApp's servers after it was seen, so keep our own copy
        media = orig.__buf ? { ...orig.__buf, cleanup() {} } : await downloadToFile(sock, orig, KINDS, MAX_SAVE_MB);
        await sendMedia(sock, me, media, caption);
        bot.lastSave = { at: Date.now(), label: o.label, type, path: "upload", ok: true };
      });
    }
  } catch (e) {
    bot.lastSave = { at: Date.now(), label: o.label, ok: false, error: e.message };
    console.error(`[${bot.number}] ${o.label} failed:`, e.message);
    await tell(String(e.message).startsWith("TOO_BIG:") ? `❌ That file is ${e.message.split(":")[1]} MB - bigger than the ${MAX_SAVE_MB} MB limit.`
      : e.message === "busy" ? "⏳ The server is busy with other downloads. Try again in a minute."
      : "❌ Could not download it. WhatsApp deletes a view-once from its servers once it was opened, and it gives no key when you reply to an old one. Do NOT reply: when a NEW view-once arrives while the bot is online, send *" + P + o.cmd + "* then *" + P + o.cmd + " 1*.").catch(() => {});
  } finally {
    media?.cleanup();
  }
  cleanup();
}

const STATUS = { kind: "status", label: "📥 Status", cmd: "statuses", pick: "send", forwardFirst: true, title: "📥 *Recent statuses*", empty: "No statuses seen yet. The bot only knows statuses that arrived while it was online." };
const VO = { kind: "viewonce", label: "👁️ View-once", cmd: "vv", pick: "vv", forwardFirst: false, title: "👁️ *Recent view-once messages*", empty: "No view-once messages seen yet. The bot only knows what arrived while it was online." };

module.exports = [
  { name: "send", aliases: ["save", "ss"], category: "tools", desc: "Save a status: .statuses then .send 2 (or reply to it)", timeoutSec: 150, run: (ctx) => run(ctx, STATUS) },
  { name: "statuses", aliases: ["sts", "statuslist"], category: "tools", desc: "List recent statuses (then .send <number>)", run: (ctx) => run(ctx, { ...STATUS, listOnly: true }) },
  { name: "vv", aliases: ["viewonce"], category: "tools", desc: "Save a view-once: .vv then .vv 1 (or reply to it)", timeoutSec: 150, run: (ctx) => run(ctx, VO) },
];
