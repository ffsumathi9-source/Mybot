function formatUptime(sec) {
  sec = Math.floor(sec);
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600),
    m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return [d && d + "d", h && h + "h", m && m + "m", s + "s"].filter(Boolean).join(" ");
}
const numberOf = (jid = "") => jid.split("@")[0].split(":")[0];

// WhatsApp timestamps can be a number, a string or a protobuf Long
function tsOf(t) {
  if (t == null) return 0;
  if (typeof t === "number") return t;
  if (typeof t.toNumber === "function") return t.toNumber();
  return Number(t) || 0;
}

// reject if a promise takes longer than `ms` (the timer is always cleared)
function withTimeout(promise, ms, label = "timeout") {
  let timer;
  const t = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error(label)), ms); });
  return Promise.race([promise, t]).finally(() => clearTimeout(timer));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

module.exports = { formatUptime, numberOf, tsOf, withTimeout, sleep };
