// Keeps the last ~150 messages the bot SENT on disk. WhatsApp asks for a re-send when a phone could not decrypt a
// message ("Waiting for this message"); that only works if we still have the message - also after a restart.
const fs = require("fs");
const path = require("path");
const bk = require("./baileys");
const { DATA } = require("./paths");

const dir = path.join(DATA, "sent");
const fileOf = (n) => path.join(dir, n + ".json");
const KEEP = 150;

function load(bot) {
  try {
    const B = bk.get();
    const obj = JSON.parse(fs.readFileSync(fileOf(bot.number), "utf8"), B.BufferJSON && B.BufferJSON.reviver);
    for (const [id, msg] of Object.entries(obj)) bot.sent.set(id, msg);
  } catch (e) {}
}

function save(bot) {
  if (!bot.sentDirty) return;
  bot.sentDirty = false;
  try {
    const B = bk.get();
    const rep = B.BufferJSON && B.BufferJSON.replacer;
    const obj = {};
    for (const [id, m] of [...bot.sent.entries()].slice(-KEEP)) {
      if (JSON.stringify(m, rep).length < 30000) obj[id] = m; // skip huge messages
    }
    fs.mkdirSync(dir, { recursive: true });
    const f = fileOf(bot.number);
    fs.writeFileSync(f + ".tmp", JSON.stringify(obj, rep));
    fs.renameSync(f + ".tmp", f);
  } catch (e) {}
}

function remove(number) { for (const f of [fileOf(number), fileOf(number) + ".tmp"]) fs.rmSync(f, { force: true }); }
module.exports = { load, save, remove };
