// The Signal library (libsignal) prints noisy errors and huge "Closing session" dumps straight to the console
// ("Bad MAC", "Failed to decrypt message with any known session ..."). They are usually harmless
// (old / re-synced chats), so count them and print ONE short line per minute instead.
const NOISE = /libsignal|Bad MAC|Failed to decrypt message with any known session|Closing (open )?session|SessionEntry|Session already|Removing old closed session|No matching sessions found|Decrypted message with closed session/i;
let hidden = 0;
let total = 0;

const text = (x) => {
  if (x && x.stack) return String(x.stack);
  if (typeof x === "string") return x;
  if (x && typeof x === "object") return x.constructor?.name || "";
  return "";
};

for (const k of ["error", "warn", "info", "log"]) {
  const orig = console[k].bind(console);
  console[k] = (...args) => {
    try { if (NOISE.test(args.map(text).join(" "))) { hidden++; total++; return; } } catch (e) {}
    orig(...args);
  };
}
setInterval(() => {
  if (hidden) { process.stdout.write(`ℹ️ ${hidden} Signal decrypt notices in the last minute (normal while chats re-sync)\n`); hidden = 0; }
}, 60000).unref();

module.exports = { total: () => total };
