// Past-paper library. One shared list for the whole server, stored in DATA/papers.json.
// Entry: { grade, subject, year, medium, type, url }   e.g. al | physics | 2023 | sinhala | paper | https://...
const fs = require("fs");
const path = require("path");
const { DATA } = require("./paths");

const FILE = path.join(DATA, "papers.json");
const MAX_MB = Number(process.env.MAX_PAPER_MB || 30);
let list = null;

function load() {
  if (list) return list;
  try { list = JSON.parse(fs.readFileSync(FILE, "utf8")); } catch (e) { list = []; }
  return list;
}
function save() {
  fs.mkdirSync(DATA, { recursive: true });
  fs.writeFileSync(FILE + ".tmp", JSON.stringify(list, null, 1));
  fs.renameSync(FILE + ".tmp", FILE);
}

const norm = (s) =>
  String(s || "").toLowerCase().replace(/a\s*\/\s*l|a\.l\.?|advanced level/g, "al").replace(/o\s*\/\s*l|o\.l\.?|ordinary level/g, "ol")
    .replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();

const label = (p) => [p.grade, p.subject, p.year, p.medium, p.type].filter(Boolean).join(" · ");

function search(query) {
  const tokens = norm(query).split(" ").filter(Boolean);
  if (!tokens.length) return [];
  return load().filter((p) => { const hay = norm(`${p.grade} ${p.subject} ${p.year} ${p.medium} ${p.type}`); return tokens.every((t) => hay.includes(t)); });
}

// "al | physics | 2023 | sinhala | paper | https://..." (one per line)
function parseLine(line) {
  const parts = line.split("|").map((s) => s.trim());
  if (parts.length < 5) return null;
  const url = parts[parts.length - 1];
  if (!/^https?:\/\//i.test(url)) return null;
  const [grade, subject, year, medium, third] = parts;
  const type = parts.length >= 6 ? third : "paper";
  return { grade: norm(grade), subject: norm(subject), year: norm(year), medium: norm(medium), type: norm(type) || "paper", url };
}
function add(entries) { load().push(...entries); save(); }
function remove(i) { const l = load(); if (i < 1 || i > l.length) return null; const [x] = l.splice(i - 1, 1); save(); return x; }

// download with a size limit
async function fetchPdf(url) {
  const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(90000) });
  if (!res.ok) throw new Error("download failed (HTTP " + res.status + ")");
  const limit = MAX_MB * 1024 * 1024;
  const declared = Number(res.headers.get("content-length") || 0);
  if (declared > limit) throw new Error(`file is bigger than ${MAX_MB} MB`);
  const chunks = []; let size = 0;
  for await (const c of res.body) {
    size += c.length;
    if (size > limit) throw new Error(`file is bigger than ${MAX_MB} MB`);
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}

module.exports = { all: load, search, label, parseLine, add, remove, fetchPdf, MAX_MB };
