// Auto voice: every file in assets/voices is a voice note. The file name (without extension)
// is the trigger word. Drop in "hello.ogg" and anyone sending exactly "hello" gets that voice note.
const fs = require("fs");
const path = require("path");

const DIR = path.join(__dirname, "..", "assets", "voices");
const map = new Map(); // trigger -> file path
const cache = new Map(); // trigger -> Buffer

const normalize = (s) =>
  s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();

try {
  for (const f of fs.readdirSync(DIR)) {
    if (/\.(ogg|opus|mp3|m4a|wav)$/i.test(f)) map.set(normalize(path.parse(f).name), path.join(DIR, f));
  }
} catch (e) {}

function find(text) {
  const file = map.get(normalize(text || ""));
  if (!file) return null;
  const key = normalize(text);
  if (!cache.has(key)) cache.set(key, fs.readFileSync(file));
  return { buffer: cache.get(key), mimetype: /\.(ogg|opus)$/i.test(file) ? "audio/ogg; codecs=opus" : "audio/mpeg" };
}

module.exports = { find, triggers: () => [...map.keys()].sort() };
