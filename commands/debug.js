// .debug -> quick health report of YOUR bot (helps to find why messages are late / missing)
const fs = require("fs");
const { DATA } = require("../lib/paths");
const { formatUptime } = require("../lib/utils");
const quiet = require("../lib/quiet");
const { selfJid } = require("../lib/self");

function writable() {
  try { fs.mkdirSync(DATA, { recursive: true }); const f = DATA + "/.w"; fs.writeFileSync(f, "1"); fs.rmSync(f); return true; } catch (e) { return false; }
}
const bk = require("../lib/baileys");
const stats = require("../lib/stats");
const runstate = require("../lib/runstate");
const heavy = require("../lib/heavy");

module.exports = {
  name: "debug", aliases: ["status", "health"], category: "main", desc: "Health report of your bot",
  run: async ({ reply, isOwner, bot, cfg }) => {
    if (!isOwner) return;
    const lastIn = bot.lastIncoming ? formatUptime((Date.now() - bot.lastIncoming) / 1000) + " ago" : "none yet";
    const up = bot.connectedAt ? formatUptime((Date.now() - bot.connectedAt) / 1000) : "-";
    await reply(
      `🩺 *Bot health*\n\n` +
      `🟢 Connection : ${bot.status} (up ${up})\n` +
      `🔁 Reconnects : ${bot.reconnects || 0}\n` +
      `💾 Last .send/.vv : ${bot.lastSave ? `${bot.lastSave.label} ${bot.lastSave.ok ? "ok via " + bot.lastSave.path : "FAILED: " + bot.lastSave.error} (${formatUptime((Date.now() - bot.lastSave.at) / 1000)} ago)` : "none yet"}\n` +
      `📬 Replies to you : ${bot.selfAcks} delivered · ${bot.pendingSelf.size} waiting${bot.lastRepair ? " · auto-repair " + formatUptime((Date.now() - bot.lastRepair) / 1000) + " ago" : ""}\n` +
      `📩 Last message handled : ${lastIn}\n` +
      `📊 Handled : ${bot.stats.messages} messages · ${bot.stats.commands} commands · ${bot.stats.errors} errors\n` +
      `🔐 Decrypt notices since start : ${quiet.total()}\n` +
      `💬 Self chat address : ${bot.store.data.selfChat ? (bot.store.data.selfChat.endsWith("@lid") ? "lid (learned)" : "phone number (learned)") : "not learned yet - send any command in Message yourself"}\n` +
      `🔄 Last server start : ${runstate.last().unclean ? "after a CRASH / kill" : "clean"} · crashes so far: ${stats.data.crashes || 0}\n` +
      `⚙️ Heavy jobs : ${heavy.state().active}/${heavy.state().max} running, ${heavy.state().waiting} waiting\n` +
      `🖥️ Server up : ${formatUptime(process.uptime())} · memory ${Math.round(process.memoryUsage().rss / 1048576)} MB\n` +
      `⚙️ Mode ${cfg.MODE} · prefix ${cfg.PREFIX}\n` +
      `💾 Data folder : ${DATA}\n` +
      `📝 Disk writable : ${writable() ? "yes" : "NO"}\n` +
      `🧩 Baileys ${bk.version()} · Node ${process.version}\n\n` +
      `_If "Decrypt notices" keeps growing fast and messages are late, remove the bot's linked device in WhatsApp and link again (needs the data Volume)._`
    );
  },
};
