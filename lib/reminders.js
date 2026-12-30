const { selfJid } = require("./self");

// send every reminder that is due to the owner's own chat
async function tick(bot) {
  await tickScheduled(bot);
  const list = bot.store.data.reminders;
  if (!list || !list.length || bot.status !== "online") return;
  const now = Date.now();
  const due = list.filter((r) => r.at <= now);
  if (!due.length) return;
  bot.store.data.reminders = list.filter((r) => r.at > now);
  bot.store.save();
  for (const r of due) {
    await bot.sock.sendMessage(selfJid(bot), { text: `⏰ *Reminder*\n\n${r.text}` }).catch(() => {});
  }
}
// messages the owner scheduled with .schedule (sent to the chat they were scheduled in)
async function tickScheduled(bot) {
  const list = bot.store.data.scheduled;
  if (!list || !list.length || bot.status !== "online") return;
  const now = Date.now();
  const due = list.filter((r) => r.at <= now);
  if (!due.length) return;
  bot.store.data.scheduled = list.filter((r) => r.at > now);
  bot.store.save();
  for (const r of due) await bot.sock.sendMessage(r.jid, { text: r.text }).catch(() => {});
}
module.exports = { tick };
