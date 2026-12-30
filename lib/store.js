// One small JSON file per user (bans, group settings, flags, notes, reminders ...).
// Written atomically (temp file + rename) with a backup copy, so a crash can never leave a half-written file.
const fs = require("fs");
const path = require("path");

function load(file) {
  for (const f of [file, file + ".bak"]) {
    try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) {}
  }
  return {};
}

function createStore(file) {
  const data = { banned: [], groups: {}, flags: {}, welcomed: false, notes: [], todos: [], reminders: [], afk: null };
  Object.assign(data, load(file));
  let timer = null;
  const flush = () => {
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const tmp = file + ".tmp";
      fs.writeFileSync(tmp, JSON.stringify(data));
      if (fs.existsSync(file)) fs.copyFileSync(file, file + ".bak");
      fs.renameSync(tmp, file);
    } catch (e) { console.error("store save failed:", e.message); }
  };
  return {
    data,
    save() { clearTimeout(timer); timer = setTimeout(flush, 500); },
    flush() { clearTimeout(timer); flush(); },
    group: (jid) => (data.groups[jid] ||= {}),
    isBanned: (n) => data.banned.includes(n),
    ban(n) { if (!data.banned.includes(n)) data.banned.push(n); this.save(); },
    unban(n) { data.banned = data.banned.filter((x) => x !== n); this.save(); },
    setFlag(k, v) { data.flags[k] = v; this.save(); },
    destroy() { clearTimeout(timer); for (const f of [file, file + ".bak", file + ".tmp"]) fs.rmSync(f, { force: true }); },
  };
}
module.exports = { createStore };
