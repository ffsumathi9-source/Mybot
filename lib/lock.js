// Guards the data folder against TWO copies of the server running at once (e.g. during a redeploy).
// Two copies using the same WhatsApp sessions corrupt them ("Bad MAC", "Waiting for this message").
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { DATA } = require("./paths");

const FILE = path.join(DATA, "instance.lock");
const ID = crypto.randomBytes(6).toString("hex");
const STALE_MS = 15000;
let timer = null;

const read = () => { try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch (e) { return null; } };
const write = () => {
  try { fs.mkdirSync(DATA, { recursive: true }); fs.writeFileSync(FILE, JSON.stringify({ id: ID, ts: Date.now(), pid: process.pid })); } catch (e) {}
};

async function acquire({ maxWaitMs = 60000 } = {}) {
  const start = Date.now();
  for (;;) {
    const cur = read();
    if (!cur || cur.id === ID || Date.now() - cur.ts > STALE_MS) break;
    if (Date.now() - start > maxWaitMs) { console.log("[lock] the other copy is still alive - taking over anyway"); break; }
    console.log("[lock] another copy of the server is running - waiting for it to stop...");
    await new Promise((r) => setTimeout(r, 3000));
  }
  write();
  timer = setInterval(() => {
    const cur = read();
    if (cur && cur.id !== ID && Date.now() - cur.ts < STALE_MS) {
      // somebody else took over the data folder: step down so we never share sessions
      require("./lifecycle").shutdown("another copy owns the data folder", 0);
      return;
    }
    write();
  }, 5000);
  timer.unref();
}
function release() {
  clearInterval(timer);
  const cur = read();
  if (cur && cur.id === ID) { try { fs.rmSync(FILE); } catch (e) {} }
}
module.exports = { acquire, release };
