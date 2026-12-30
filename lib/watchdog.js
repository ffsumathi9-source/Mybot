// Memory watchdog. On a small server a few big downloads can use up all RAM and the platform then KILLS the
// process in the middle of a write. This trims caches early and, if memory is critical, restarts cleanly first.
const fs = require("fs");

function limitBytes() {
  const fromEnv = Number(process.env.MEMORY_LIMIT_MB || 0) * 1048576;
  if (fromEnv) return fromEnv;
  for (const f of ["/sys/fs/cgroup/memory.max", "/sys/fs/cgroup/memory/memory.limit_in_bytes"]) {
    try {
      const v = fs.readFileSync(f, "utf8").trim();
      if (/^\d+$/.test(v) && Number(v) > 0 && Number(v) < 1e14) return Number(v);
    } catch (e) {}
  }
  return 0;
}

const LIMIT = limitBytes();
let pressure = false;

function check() {
  if (!LIMIT) return;
  const ratio = process.memoryUsage().rss / LIMIT;
  pressure = ratio > 0.75;
  if (ratio > 0.8) {
    try { // drop caches
      for (const b of require("./manager").bots.values()) { b.cache.clear(); while (b.sent.size > 50) b.sent.delete(b.sent.keys().next().value); while (b.keep.size > 20) b.keep.delete(b.keep.keys().next().value); }
    } catch (e) {}
    if (global.gc) global.gc();
  }
  if (ratio > 0.93) {
    console.log(`[watchdog] memory ${Math.round(ratio * 100)}% of the limit - restarting cleanly before the platform kills us`);
    require("./lifecycle").shutdown("memory critical", 0);
  }
}

function start() { if (LIMIT) setInterval(check, 15000).unref(); }
module.exports = { start, check, underPressure: () => pressure, limitMB: () => Math.round(LIMIT / 1048576) };
