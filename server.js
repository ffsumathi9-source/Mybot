// Website: friends enter their number, get a pair code, link it in WhatsApp -> their bot starts.
const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const manager = require("./lib/manager");
const { useAtomicAuthState } = require("./lib/authstate");
const bk = require("./lib/baileys");
const stats = require("./lib/stats");
const { SESS } = require("./lib/paths");
const lock = require("./lib/lock");
const watchdog = require("./lib/watchdog");
const { formatUptime } = require("./lib/utils");

const sessions = new Map(); // pairing attempts
const ipHits = new Map();
const numHits = new Map();
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

const app = express();
app.set("trust proxy", 1);
app.use(express.json({ limit: "10kb" }));
app.use(express.static(path.join(__dirname, "public")));

// simple rate limits (also protects random people from getting pairing-code notifications)
function tooMany(map, key, max, windowMs) {
  const now = Date.now();
  const list = (map.get(key) || []).filter((t) => now - t < windowMs);
  if (list.length >= max) { map.set(key, list); return true; }
  list.push(now); map.set(key, list);
  return false;
}

function cleanupDir(s) {
  if (!manager.bots.has(s.number)) fs.rmSync(s.dir, { recursive: true, force: true });
}
function fail(s, error) {
  if (s.status === "linked" || s.status === "finishing") return;
  s.status = "error"; s.error = error; s.closed = true;
  clearTimeout(s.timer);
  try { s.sock?.end(undefined); } catch (e) {}
  setTimeout(() => cleanupDir(s), 2000);
  setTimeout(() => sessions.delete(s.id), 5 * 60 * 1000);
}

async function onLinked(s, sock) {
  if (s.closed || s.status === "finishing" || s.status === "linked") return;
  s.status = "finishing";
  // give WhatsApp a few seconds to finish the first key exchange on THIS connection...
  await delay(5000);
  s.closed = true;
  clearTimeout(s.timer);
  try {
    // ...then hand this very connection to the bot (no second socket, no hand-over gap)
    s.bot = await manager.adoptBot(s.number, sock, s.saveCreds);
    stats.data.everLinked++;
    s.status = "linked";
  } catch (e) {
    console.error("adopt failed:", e);
    s.status = "error"; s.error = "Linked, but the bot could not start. Please try again.";
  }
  setTimeout(() => sessions.delete(s.id), 5 * 60 * 1000);
}

async function connect(s) {
  const { state, saveCreds } = await useAtomicAuthState(s.dir);
  s.saveCreds = saveCreds;
  const sock = await manager.makeSock(state, async (key) => s.bot?.sent.get(key.id));
  s.sock = sock;
  sock.ev.on("creds.update", () => saveCreds().catch(() => {}));

  if (!state.creds.registered && !s.codeRequested) {
    s.codeRequested = true;
    setTimeout(async () => {
      try {
        const code = await sock.requestPairingCode(s.number);
        s.code = code.match(/.{1,4}/g).join("-");
        s.status = "waiting";
      } catch (e) { fail(s, "Could not get a pairing code. Check the number and try again."); }
    }, 3000);
  }

  sock.ev.on("connection.update", async ({ connection, lastDisconnect }) => {
    if (s.closed || s.sock !== sock) return;
    if (connection === "open") await onLinked(s, sock);
    if (connection === "close") {
      const code = lastDisconnect?.error?.output?.statusCode;
      if (code === 515) return connect(s); // restart required: normal right after pairing
      fail(s, "The code expired or linking was cancelled. Please try again.");
    }
  });
}

app.post("/api/pair", async (req, res) => {
  try {
    if (!req.body.consent) return res.status(400).json({ error: "Please accept the notice first." });
    let number = String(req.body.number || "").replace(/\D/g, "");
    if (/^0\d{9}$/.test(number)) number = "94" + number.slice(1); // 0771234567 -> 94771234567
    if (number.length < 8 || number.length > 15) return res.status(400).json({ error: "Enter your number with country code, e.g. 94771234567." });
    if (tooMany(ipHits, req.ip, 6, 10 * 60 * 1000) || tooMany(numHits, number, 3, 60 * 60 * 1000))
      return res.status(429).json({ error: "Too many tries. Please wait a few minutes." });

    const existing = manager.bots.get(number);
    if (existing && existing.status === "needs-relink") await manager.removeBot(number); // broken session: start fresh
    if (manager.bots.has(number))
      return res.status(409).json({ error: "This number already has a bot. Open WhatsApp and send .menu. To remove it first, send .unlink confirm from your WhatsApp." });
    const sum = manager.summary();
    if (sum.total >= manager.MAX_BOTS) return res.status(503).json({ error: "All slots are full right now. Please ask the owner." });
    if ([...sessions.values()].filter((x) => !x.closed).length >= 6) return res.status(503).json({ error: "Server is busy. Try again in a minute." });

    const id = crypto.randomBytes(6).toString("hex");
    const dir = path.join(SESS, number);
    fs.rmSync(dir, { recursive: true, force: true }); // stale half-finished attempt
    const s = { id, number, dir, status: "starting", code: null, error: null, closed: false };
    sessions.set(id, s);
    s.timer = setTimeout(() => fail(s, "Time is up. Please start again."), 4 * 60 * 1000);
    await connect(s);
    res.json({ id });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

app.get("/api/status/:id", (req, res) => {
  const s = sessions.get(req.params.id);
  if (!s) return res.status(404).json({ status: "error", error: "Session expired. Please start again." });
  res.json({ status: s.status, code: s.code, error: s.error });
});

app.get("/api/stats", (req, res) => {
  const sum = manager.summary();
  res.json({ online: sum.online, total: sum.total, max: sum.max, commands: stats.data.commands, uptime: Math.floor(process.uptime()) });
});

app.get("/healthz", (req, res) => res.send("ok"));

// ---------- host admin panel (only when ADMIN_KEY is set) ----------
const ADMIN_KEY = process.env.ADMIN_KEY || "";
const adminFails = new Map();
function admin(req, res, next) {
  if (!ADMIN_KEY) return res.status(404).end();
  const now = Date.now();
  const fails = (adminFails.get(req.ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  if (fails.length >= 8) return res.status(429).json({ error: "Too many wrong keys. Wait 10 minutes." });
  const a = Buffer.from(String(req.get("x-admin-key") || "")), b = Buffer.from(ADMIN_KEY);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    fails.push(now); adminFails.set(req.ip, fails);
    return res.status(401).json({ error: "Wrong key" });
  }
  next();
}
app.get("/api/admin/system", admin, (req, res) => {
  const sum = manager.summary();
  res.json({ ...sum, uptime: formatUptime(process.uptime()), memoryMB: Math.round(process.memoryUsage().rss / 1048576), memoryLimitMB: watchdog.limitMB(), pressure: watchdog.underPressure(), commands: stats.data.commands,
    crashes: stats.data.crashes || 0, lastStart: require("./lib/runstate").last().unclean ? "after a crash" : "clean", heavy: require("./lib/heavy").state() });
});
app.get("/api/admin/bots", admin, (req, res) => {
  res.json([...manager.bots.values()].map((b) => ({
    number: b.number, status: b.status, mode: b.cfg.MODE,
    connectedFor: b.connectedAt && b.status === "online" ? formatUptime((Date.now() - b.connectedAt) / 1000) : "-",
    reconnects: b.reconnects || 0, lastMessage: b.lastIncoming ? formatUptime((Date.now() - b.lastIncoming) / 1000) + " ago" : "-",
    messages: b.stats.messages, commands: b.stats.commands, errors: b.stats.errors,
  })));
});
app.post("/api/admin/restart", admin, async (req, res) => {
  const n = String(req.body.number || "").replace(/\D/g, "");
  if (!manager.bots.has(n)) return res.status(404).json({ error: "No such bot" });
  manager.restartBot(n).catch(() => {});
  res.json({ ok: true });
});
app.post("/api/admin/remove", admin, async (req, res) => {
  const n = String(req.body.number || "").replace(/\D/g, "");
  if (!manager.bots.has(n)) return res.status(404).json({ error: "No such bot" });
  await manager.removeBot(n, { logout: true });
  res.json({ ok: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  console.log(`Website running on port ${PORT}`);
  watchdog.start();
  try { await lock.acquire(); } catch (e) { console.error("lock:", e.message); }
  const rs = require("./lib/runstate").start();
  if (rs.unclean) {
    stats.data.crashes = (stats.data.crashes || 0) + 1;
    console.log("[run] the previous run did NOT end cleanly (crash / killed / out of memory)");
  }
  manager.loadAll({ precaution: rs.unclean }).catch((e) => console.error(e));
});
