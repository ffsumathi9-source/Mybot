// Text toys: stylish fonts, text stickers, quotes, Sri Lanka facts, countdowns
const FACTS = [
  "🇱🇰 Sri Lanka has 8 UNESCO World Heritage Sites, including Sigiriya, Galle Fort and the Sacred City of Kandy.",
  "🌳 The Jaya Sri Maha Bodhi in Anuradhapura was planted in 288 BC - it is one of the oldest documented trees planted by humans.",
  "🏔️ Sri Pada (Adam's Peak) is about 2,243 m high and is a pilgrimage site for several religions.",
  "🏏 Sri Lanka won the Cricket World Cup in 1996 under captain Arjuna Ranatunga.",
  "🐋 The seas off Mirissa are one of the best places in the world to see blue whales.",
  "🍃 Ceylon cinnamon is native to Sri Lanka and is often called “true cinnamon”.",
  "🏯 Sigiriya, the “Lion Rock” fortress, dates from the 5th century CE.",
  "📚 Sri Lanka has one of the highest literacy rates in South Asia (around 92%).",
  "🌕 Every full-moon day (Poya) is a public holiday in Sri Lanka.",
  "🚂 The train ride between Kandy and Ella is famous for its tea-country views.",
  "🏝️ Sri Lanka is an island of about 65,600 square kilometres.",
];
const QUOTES = [
  "“Little by little, a little becomes a lot.”",
  "“The best time to plant a tree was 20 years ago. The second best time is now.”",
  "“It always seems impossible until it is done.”",
  "“A smooth sea never made a skilled sailor.”",
  "“Do what you can, with what you have, where you are.”",
  "“Fall seven times, stand up eight.”",
  "“Well begun is half done.”",
  "“The journey of a thousand miles begins with a single step.”",
  "“Don't watch the clock; do what it does - keep going.”",
  "“Hard work beats talent when talent doesn't work hard.”",
  "“Be the change you wish to see in the world.”",
  "“Patience is bitter, but its fruit is sweet.”",
];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// ---- fancy fonts (Unicode letters; they only change A-Z, a-z, 0-9)
const range = (u, l, d, ex = {}) => (ch) => {
  if (ex[ch]) return ex[ch];
  const c = ch.codePointAt(0);
  if (c >= 65 && c <= 90 && u) return String.fromCodePoint(u + c - 65);
  if (c >= 97 && c <= 122 && l) return String.fromCodePoint(l + c - 97);
  if (c >= 48 && c <= 57 && d) return String.fromCodePoint(d + c - 48);
  return ch;
};
const SMALLCAPS = Object.fromEntries([..."abcdefghijklmnopqrstuvwxyz"].map((c, i) => [c, [..."ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ"][i]]));
const STYLES = [
  ["Bold italic", range(0x1d468, 0x1d482, 0x1d7ce)],
  ["Bold", range(0x1d5d4, 0x1d5ee, 0x1d7ec)],
  ["Italic", range(0x1d434, 0x1d44e, 0, { h: "ℎ" })],
  ["Script", range(0x1d4d0, 0x1d4ea, 0)],
  ["Gothic", range(0x1d56c, 0x1d586, 0)],
  ["Double", range(0x1d538, 0x1d552, 0x1d7d8, { C: "ℂ", H: "ℍ", N: "ℕ", P: "ℙ", Q: "ℚ", R: "ℝ", Z: "ℤ" })],
  ["Mono", range(0x1d670, 0x1d68a, 0x1d7f6)],
  ["Circles", (ch) => { const c = ch.codePointAt(0); if (c >= 65 && c <= 90) return String.fromCodePoint(0x24b6 + c - 65); if (c >= 97 && c <= 122) return String.fromCodePoint(0x24d0 + c - 97); if (c >= 49 && c <= 57) return String.fromCodePoint(0x2460 + c - 49); if (c === 48) return "⓪"; return ch; }],
  ["Small caps", (ch) => SMALLCAPS[ch.toLowerCase()] || ch],
  ["Wide", (ch) => { const c = ch.codePointAt(0); return c >= 33 && c <= 126 ? String.fromCodePoint(0xff01 + c - 33) : ch; }],
];
const fancy = (text, i) => [...text].map(STYLES[i][1]).join("");

// ---- text -> sticker (SVG -> PNG -> sticker)
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));
function wrapLines(text, max) {
  const words = text.split(/\s+/).filter(Boolean), lines = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > max && cur) { lines.push(cur); cur = w; } else cur = (cur + " " + w).trim();
    while (cur.length > max * 1.5) { lines.push(cur.slice(0, max)); cur = cur.slice(max); }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 8);
}
const COLORS = ["#ffffff", "#ffe066", "#74f0c1", "#ff8fab", "#9ad1ff", "#ffb366"];
function textSvg(text) {
  const n = text.length;
  const max = n <= 8 ? 8 : n <= 20 ? 11 : 15;
  const lines = wrapLines(text, max);
  const size = Math.min(150, Math.floor(440 / Math.max(lines.length, 1) / 1.25), Math.floor(480 / max * 1.6));
  const lh = size * 1.25, top = 256 - ((lines.length - 1) * lh) / 2;
  const color = pick(COLORS);
  const tspans = lines.map((l, i) => `<text x="256" y="${top + i * lh}" text-anchor="middle" dominant-baseline="middle" font-family="Noto Sans Sinhala, Noto Sans Tamil, Noto Sans, DejaVu Sans, sans-serif" font-weight="800" font-size="${size}" fill="${color}" stroke="#111" stroke-width="${Math.max(4, size / 12)}" paint-order="stroke" stroke-linejoin="round">${esc(l)}</text>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">${tspans}</svg>`;
}

function daysUntil(dateStr, tz) {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: tz }).split("-").map(Number);
  const [y, m, d] = dateStr.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(today[0], today[1] - 1, today[2])) / 86400000);
}
const validDate = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); if (!m) return false; const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3]; };

module.exports = [
  {
    name: "fancy", aliases: ["font", "style"], category: "fun", desc: "Stylish fonts: .fancy Dineth  (.fancy 2 Dineth = one style)",
    run: async (ctx) => {
      let args = ctx.args; let only = null;
      if (/^\d{1,2}$/.test(args[0] || "") && args.length > 1) { only = Number(args[0]) - 1; args = args.slice(1); }
      const t = args.join(" ").trim();
      if (!t) return ctx.reply(`🔤 Usage: ${ctx.cfg.PREFIX}fancy <text>\nOne style: ${ctx.cfg.PREFIX}fancy 2 <text>`);
      if (t.length > 80) return ctx.reply("❌ Please use a shorter text (max 80 letters).");
      if (only !== null && STYLES[only]) return ctx.reply(fancy(t, only));
      await ctx.reply("🔤 *Fancy text*\n\n" + STYLES.map(([n], i) => `${i + 1}. ${fancy(t, i)}`).join("\n") + `\n\n_(Letters A-Z and numbers only. Pick one: ${ctx.cfg.PREFIX}fancy 3 ${t.slice(0, 10)})_`);
    },
  },
  {
    name: "ttp", aliases: ["attp", "textsticker"], category: "tools", desc: "Text sticker: .ttp ආයුබෝවන්",
    run: async (ctx) => {
      const t = ctx.text.replace(/^\S+\s*/, "").trim() || ctx.quoted?.message?.conversation || ctx.quoted?.message?.extendedTextMessage?.text || "";
      if (!t) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}ttp <text>   (Sinhala works too)`);
      if (t.length > 120) return ctx.reply("❌ Please use a shorter text (max 120 letters).");
      try {
        const png = await require("sharp")(Buffer.from(textSvg(t))).png().toBuffer();
        const { Sticker, StickerTypes } = require("wa-sticker-formatter");
        const out = await new Sticker(png, { pack: ctx.cfg.STICKER_PACK, author: ctx.cfg.BOT_NAME, type: StickerTypes.FULL, quality: 80 }).toBuffer();
        await ctx.sock.sendMessage(ctx.from, { sticker: out }, { quoted: ctx.msg });
      } catch (e) { console.error("ttp:", e.message); await ctx.reply("❌ Could not make the sticker."); }
    },
  },
  { name: "quote", aliases: ["motivate"], category: "fun", desc: "A motivational quote", run: async (ctx) => ctx.reply(`💭 ${pick(QUOTES)}`) },
  { name: "fact", aliases: ["lankafact"], category: "lk", desc: "A fact about Sri Lanka", run: async (ctx) => ctx.reply(pick(FACTS)) },
  {
    name: "countdown", aliases: ["days", "cd"], category: "utility", desc: "Days left: .countdown add Exam 2026-12-05",
    run: async (ctx) => {
      if (!ctx.isOwner) return ctx.reply("❌ Owner only command.");
      const list = (ctx.store.data.countdowns ||= []); const P = ctx.cfg.PREFIX; const tz = ctx.cfg.TIMEZONE;
      const sub = (ctx.args[0] || "").toLowerCase();
      if (sub === "add") {
        const date = ctx.args[ctx.args.length - 1]; const name = ctx.args.slice(1, -1).join(" ").trim();
        if (!name || !validDate(date)) return ctx.reply(`Usage: ${P}countdown add <name> <YYYY-MM-DD>\nExample: ${P}countdown add A/L Exam 2026-12-05`);
        if (list.length >= 20) return ctx.reply("❌ Maximum 20 countdowns.");
        list.push({ name: name.slice(0, 40), date }); ctx.store.save();
        return ctx.reply(`✅ Added: ${name} → ${daysUntil(date, tz)} day(s) left`);
      }
      if (sub === "del") { const n = parseInt(ctx.args[1], 10); if (!list[n - 1]) return ctx.reply("❌ No such number."); list.splice(n - 1, 1); ctx.store.save(); return ctx.reply("🗑️ Removed."); }
      if (!list.length) return ctx.reply(`⏳ No countdowns yet.\n${P}countdown add A/L Exam 2026-12-05`);
      const rows = list.map((c, i) => { const d = daysUntil(c.date, tz); return `${i + 1}. *${c.name}* — ${d > 0 ? `${d} days (${Math.floor(d / 7)}w ${d % 7}d)` : d === 0 ? "TODAY! 🎯" : `${-d} days ago`}`; });
      await ctx.reply(`⏳ *Countdowns*\n\n${rows.join("\n")}\n\n${P}countdown add <name> <date> · ${P}countdown del <n>`);
    },
  },
];
