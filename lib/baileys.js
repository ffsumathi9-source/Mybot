// Loads @whiskeysockets/baileys whether it is the classic CommonJS build (6.x) or the newer ESM build (7.x),
// so the library can be upgraded without touching the rest of the code (see BAILEYS_VERSION in the README).
const fs = require("fs");
const path = require("path");

let B = null;

async function load() {
  if (B) return B;
  const ns = await import("@whiskeysockets/baileys");
  const cjs = ns.default && typeof ns.default === "object" ? ns.default : null; // 6.x: module.exports object
  const make = typeof ns.default === "function" ? ns.default : cjs && typeof cjs.default === "function" ? cjs.default : ns.makeWASocket || cjs?.makeWASocket;
  if (typeof make !== "function") throw new Error("Could not find makeWASocket in @whiskeysockets/baileys");
  B = { ...(cjs || {}), ...ns, makeWASocket: make };
  return B;
}
const get = () => { if (!B) throw new Error("Baileys is not loaded yet"); return B; };
const set = (b) => { B = b; }; // for tests

function version() {
  try { return JSON.parse(fs.readFileSync(path.join(__dirname, "..", "node_modules", "@whiskeysockets", "baileys", "package.json"), "utf8")).version; } catch (e) { return "?"; }
}
module.exports = { load, get, set, version };
