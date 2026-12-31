// Runs many WhatsApp bots (one per linked user) inside this one process.
const fs = require("fs");
const path = require("path");
const pino = require("pino");
const bk = require("./baileys");
const base = require("../config");
const { SESS, USERS } = require("./paths");
const { createStore } = require("./store");
const { handleMessage, onParticipants } = require("./handler");
const { wrap } = require("./sentstore");
const { shouldProcess } = require("./filter");
const { useAtomicAuthState } = require("./authstate");
const { createLimiter } = require("./ratelimit");
const { plan } = require("./reconnect");
const { tick: remindersTick } = require("./reminders");
const { selfJid, isSelfChat } = require("./self");
const sentdisk = require("./sentdisk");
const { sleep } = require("./utils");

const logger = pino({ level: "silent" });
const MAX_BOTS = Number(process.env.MAX_BOTS || 20);
const bots = new Map(); // number -> bot
const userFile = (n) => path.join(USERS, n + ".json");

function clearTimers(bot) {
  clearTimeout(bot.connectTimer);
  clearTimeout(bot.retryTimer);
  for (const i of bot.intervals) clearInterval(i);
  bot.intervals = [];
}

// one place that creates a WhatsApp socket (also used by the pairing website)
async function makeSock(state, getMessage) {
  const B = bk.get();
  let version;
  try { ({ version } = await B.fetchLatestBaileysVersion()); } catch (e) { console.log("could not fetch the latest WhatsApp web version (using the library default):", e.message); }
  return B.makeWASocket({
    version, logger, printQRInTerminal: false,
    // cached key store = far fewer "Bad MAC" / lost-key problems than reading the key files on every message
    auth: { creds: state.creds, keys: B.makeCacheableSignalKeyStore(state.keys, logger) },
    browser: B.Browsers.ubuntu("Chrome"), markOnlineOnConnect: false, syncFullHistory: false,
    keepAliveIntervalMs: 25000, connectTimeoutMs: 60000,
    getMessage, // lets WhatsApp retry messages the phone could not decrypt
  });
}

function onOpen(bot, sock) {
  clearTimeout(bot.connectTimer);
  bot.status = "online";
  bot.attempts = 0;
  bot.connectedAt = Date.now();
  console.log(`✅ [${bot.number}] online`);
  if (!bot.store.data.welcomed) {
    bot.store.data.welcomed = true;
    bot.store.save();
    sock.sendMessage(selfJid(bot), {
      text: `🎉 *${bot.cfg.BOT_NAME}* is now active on your number!\n\nOpen this chat (Message yourself) and send *${bot.cfg.PREFIX}ping* once, then *${bot.cfg.PREFIX}menu*\n\n• Only you can use the bot right now (private mode). Send *${bot.cfg.PREFIX}mode public* to let others use it.\n• To remove the bot: *${bot.cfg.PREFIX}unlink confirm*`,
    }).catch(() => {});
  }
}

// connect all handlers to a socket (new one, or one that is already open - see adoptBot)
function attach(bot, sock, saveCreds) {
  wrap(bot, sock);
  bot.sock = sock;

  sock.ev.on("creds.update", () => saveCreds().catch((e) => console.error(`[${bot.number}] saving creds failed:`, e.message)));

  sock.ev.on("connection.update", async ({ connection, lastDisconnect }) => {
    if (bot.stopped || bot.sock !== sock) return;
    if (connection === "open") onOpen(bot, sock);
    if (connection === "close") {
      if (bot.closedSock === sock) return; // handle each socket's close only once
      bot.closedSock = sock;
      clearTimeout(bot.connectTimer);
      clearTimeout(bot.retryTimer);
      bot.status = "offline";
      bot.reconnects = (bot.reconnects || 0) + 1;
      bot.attempts = (bot.attempts || 0) + 1;
      const code = lastDisconnect?.error?.output?.statusCode;
      const p = plan(code, bot);
      if (code === 405 || code === 428 || code === 411) console.log(`[${bot.number}] WhatsApp closed the connection (code ${code}). If this keeps repeating the WhatsApp library is too old: set BAILEYS_VERSION=latest and redeploy.`);
      if (p.action === "remove") { console.log(`[${bot.number}] ${p.why} - removing`); return removeBot(bot.number); }
      if (p.action === "stop") { bot.status = "needs-relink"; console.log(`[${bot.number}] STOPPED: ${p.why}`); return; }
      if (p.why) console.log(`[${bot.number}] ${p.why}. Retrying in ${Math.round(p.delay / 1000)}s`);
      bot.retryTimer = setTimeout(() => connect(bot).catch((e) => console.error(e)), p.delay);
    }
  });

  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    if (bot.stopped || bot.sock !== sock) return;
    for (const msg of messages) {
      if (process.env.DEBUG_LOG) console.log(`[${bot.number}] upsert type=${type} fromMe=${msg.key?.fromMe} chat=${msg.key?.remoteJid} ok=${shouldProcess(bot, msg, type)} content=${Object.keys(msg.message || {}).join("+") || "none"}`);
      if (!shouldProcess(bot, msg, type)) continue;
      bot.lastIncoming = Date.now();
      bot.stats.messages++;
      await handleMessage(bot, msg).catch((e) => { bot.stats.errors++; console.error(`[${bot.number}]`, e); });
    }
  });
  // delivery receipts: a reply to the owner that never gets delivered means the phone cannot read it (broken session)
  sock.ev.on("messages.update", (updates) => {
    if (bot.sock !== sock) return;
    for (const u of updates || []) {
      const id = u.key?.id, st = u.update?.status;
      if (!id || !u.key.fromMe || !(st >= 3)) continue; // 3 = delivered, 4 = read
      if (bot.pendingSelf.has(id)) { bot.pendingSelf.delete(id); bot.selfAckAt = Date.now(); bot.selfAcks++; }
    }
  });
  sock.ev.on("group-participants.update", (ev) => onParticipants(bot, ev).catch(() => {}));
  sock.ev.on("call", async (calls) => {
    if (!bot.cfg.ANTI_CALL || bot.sock !== sock) return;
    for (const c of calls || []) {
      if (c.status !== "offer") continue;
      try {
        await sock.rejectCall(c.id, c.from);
        await sock.sendMessage(c.from, { text: "📵 This is a bot number - calls are not answered. Please send a message instead." });
      } catch (e) {}
    }
  });
}

async function connect(bot) {
  if (bot.stopped) return;
  clearTimeout(bot.connectTimer);
  clearTimeout(bot.retryTimer);

  let state, saveCreds;
  try {
    ({ state, saveCreds } = await useAtomicAuthState(path.join(SESS, bot.number)));
  } catch (e) {
    console.error(`[${bot.number}] could not open the session folder:`, e.message);
    bot.retryTimer = setTimeout(() => connect(bot).catch(() => {}), 10000);
    return;
  }
  const sock = await makeSock(state, async (key) => bot.sent.get(key.id));
  bot.status = "connecting";
  attach(bot, sock, saveCreds);

  // a connection attempt that never finishes is cut after 90 s and retried
  bot.connectTimer = setTimeout(() => {
    if (bot.sock === sock && bot.status !== "online") {
      console.log(`[${bot.number}] connection attempt stuck - retrying`);
      try { sock.end(new Error("connect timeout")); } catch (e) {}
    }
  }, 90000);
}

function newBot(number) {
  const store = createStore(userFile(number));
  const bot = {
    number, store, sock: null, status: "connecting", stopped: false, attempts: 0, reconnects: 0,
    startedAt: Date.now(), aiUse: { day: "", count: 0 },
    cache: new Map(), keep: new Map(), sent: new Map(), seen: new Set(), selfDeleted: new Set(),
    lastPaper: new Map(), spam: new Map(), quiz: new Map(), timers: new Map(), lastReact: new Map(), lastVoice: new Map(), afkReplied: new Map(), lastAuto: new Map(),
    limiter: createLimiter({ max: Number(process.env.COMMANDS_PER_MINUTE || 15), windowMs: 60000 }),
    running: 0, warnedLimit: new Map(), intervals: [], pendingSelf: new Map(), selfAcks: 0, selfAckAt: 0, lastRepair: 0, sentDirty: false,
    stats: { messages: 0, commands: 0, errors: 0 },
    cfg: { ...base, OWNER_NUMBER: number, ...store.data.flags },
  };
  bots.set(number, bot);
  sentdisk.load(bot);
  bot.onSent = (jid, sent) => { if (isSelfChat(bot, jid) && sent?.key?.id) bot.pendingSelf.set(sent.key.id, Date.now()); };
  bot.intervals.push(setInterval(() => sentdisk.save(bot), 30000));
  bot.intervals.push(setInterval(() => selfHealCheck(bot).catch(() => {}), 30000));
  // reminders every 20 s, a liveness check every minute (a socket that silently died is restarted), always-online presence
  bot.intervals.push(setInterval(() => remindersTick(bot).catch(() => {}), 20000));
  bot.intervals.push(setInterval(() => {
    if (bot.status === "online" && bot.sock?.ws && bot.sock.ws.isOpen === false) {
      console.log(`[${bot.number}] socket is not open any more - reconnecting`);
      try { bot.sock.end(new Error("liveness check")); } catch (e) {}
    }
  }, 60000));
  bot.intervals.push(setInterval(() => {
    if (bot.cfg.ALWAYS_ONLINE && bot.status === "online") bot.sock?.sendPresenceUpdate("available").catch(() => {});
  }, 50000));
  return bot;
}

async function startBot(number) {
  const existing = bots.get(number);
  if (existing && !existing.stopped) return existing;
  const bot = newBot(number);
  await connect(bot);
  return bot;
}

// The pairing website hands over its ALREADY OPEN socket. No second connection is made, so nothing can get lost
// in a hand-over (this was a suspected cause of "Waiting for this message" right after linking).
async function adoptBot(number, sock, saveCreds) {
  const existing = bots.get(number);
  if (existing && !existing.stopped) { try { existing.sock?.end(undefined); } catch (e) {} clearTimers(existing); bots.delete(number); }
  const bot = newBot(number);
  attach(bot, sock, saveCreds);
  onOpen(bot, sock);
  return bot;
}

async function removeBot(number, { logout = false } = {}) {
  const bot = bots.get(number);
  if (bot) {
    bot.stopped = true;
    clearTimers(bot);
    if (logout) { try { await bot.sock.logout(); } catch (e) {} } else { try { bot.sock?.end(undefined); } catch (e) {} }
    bot.store.destroy();
    bots.delete(number);
  }
  sentdisk.remove(number);
  fs.rmSync(path.join(SESS, number), { recursive: true, force: true });
  fs.rmSync(userFile(number), { force: true });
}

// Delete the saved Signal sessions (not the login!) so fresh ones are negotiated. all=false: only sessions with the
// owner's own devices (the phone) - that is where "Waiting for this message" comes from.
function deleteSessions(number, lidUser, all) {
  const dir = path.join(SESS, number);
  let n = 0;
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
    const m = /^session-(.+)\.\d+\.json$/.exec(f);
    if (!m) continue;
    const user = m[1].replace(/_\d+$/, "");
    if (all || user === number || (lidUser && user === lidUser)) { fs.rmSync(path.join(dir, f), { force: true }); n++; }
  }
  return n;
}

async function selfHealCheck(bot) {
  if (bot.status !== "online" || !bot.selfAcks) return; // only when we know delivery receipts work for this bot
  const now = Date.now();
  for (const [id, t] of bot.pendingSelf) if (now - t > 15 * 60000) bot.pendingSelf.delete(id);
  const stuck = [...bot.pendingSelf.values()].filter((t) => now - t > 45000).length;
  if (stuck >= 3 && now - bot.selfAckAt > 10 * 60000 && now - bot.lastRepair > 6 * 3600 * 1000) {
    console.log(`[${bot.number}] replies to the owner are not being delivered - repairing the sessions with the owner's devices`);
    await restartBot(bot.number, { repair: true, all: false, lastRepair: now });
  }
}

async function restartBot(number, opts = {}) {
  const bot = bots.get(number);
  if (!bot) return null;
  const lidUser = String(bot.sock?.user?.lid || "").split(":")[0].split("@")[0];
  bot.stopped = true;
  clearTimers(bot);
  bot.store.flush();
  sentdisk.save(bot);
  try { bot.sock?.end(undefined); } catch (e) {}
  bots.delete(number);
  await sleep(1500);
  if (opts.repair) console.log(`[${number}] repair: removed ${deleteSessions(number, lidUser, !!opts.all)} saved session file(s)`);
  const nb = await startBot(number);
  if (opts.lastRepair) nb.lastRepair = opts.lastRepair;
  return nb;
}

// used on shutdown: save everything, close the sockets (NO logout - the sessions stay valid)
function stopAll() {
  for (const bot of bots.values()) {
    bot.stopped = true;
    clearTimers(bot);
    try { bot.store.flush(); } catch (e) {}
    try { sentdisk.save(bot); } catch (e) {}
    try { bot.sock?.end(undefined); } catch (e) {}
  }
}

// start every saved session when the server boots (slowly, to avoid a burst of connections)
async function loadAll({ precaution = false } = {}) {
  if (!fs.existsSync(SESS)) return;
  await sleep(Number(process.env.STARTUP_DELAY_SEC || 5) * 1000);
  for (const n of fs.readdirSync(SESS)) {
    if (!fs.existsSync(path.join(SESS, n, "creds.json")) && !fs.existsSync(path.join(SESS, n, "creds.bak.json"))) continue;
    if (precaution) {
      // the last run did not end cleanly: reset the sessions with the owner's own phone before connecting
      let lidUser = "";
      try { lidUser = String(JSON.parse(fs.readFileSync(path.join(SESS, n, "creds.json"), "utf8")).me?.lid || "").split(":")[0].split("@")[0]; } catch (e) {}
      console.log(`[${n}] precaution after an unclean exit: removed ${deleteSessions(n, lidUser, false)} session file(s) with the owner's devices`);
    }
    try { await startBot(n); } catch (e) { console.error("failed to start", n, e.message); }
    await sleep(1500);
  }
}

function summary() {
  let online = 0;
  for (const b of bots.values()) if (b.status === "online") online++;
  return { online, total: bots.size, max: MAX_BOTS };
}

module.exports = { selfHealCheck, makeSock, startBot, adoptBot, removeBot, restartBot, stopAll, loadAll, summary, bots, MAX_BOTS };
