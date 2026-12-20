const crypto = require("crypto");
const { convert, units } = require("../lib/units");
const { selfJid } = require("../lib/self");

const ownerOnly = (ctx) => (ctx.isOwner ? false : (ctx.reply("❌ Owner only command."), true));
const body = (ctx) => ctx.text.replace(/^\S+\s*/, "").trim();
const todayIn = (tz) => new Date().toLocaleDateString("en-CA", { timeZone: tz }); // YYYY-MM-DD

function parseDate(s) {
  const m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s) || /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s);
  if (!m) return null;
  const [y, mo, d] = m[1].length === 4 ? [+m[1], +m[2], +m[3]] : [+m[3], +m[2], +m[1]];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d ? { y, mo, d } : null;
}

module.exports = [
  {
    name: "poll", category: "utility", desc: "Make a poll: .poll Lunch? | Rice | Noodles",
    run: async (ctx) => {
      const parts = body(ctx).split("|").map((s) => s.trim()).filter(Boolean);
      if (parts.length < 3 || parts.length > 13) return ctx.reply(`📊 Usage: ${ctx.cfg.PREFIX}poll Question | option 1 | option 2 | ...  (2-12 options)`);
      const [name, ...values] = parts;
      await ctx.sock.sendMessage(ctx.from, { poll: { name: name.slice(0, 200), values: values.map((v) => v.slice(0, 100)), selectableCount: 1 } });
    },
  },
  {
    name: "password", aliases: ["pass", "genpass"], category: "utility", desc: "Strong random password (sent to your own chat)",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      const len = Math.min(64, Math.max(8, parseInt(ctx.args[0], 10) || 16));
      const set = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*?";
      let p = "";
      for (let i = 0; i < len; i++) p += set[crypto.randomInt(set.length)];
      await ctx.sock.sendMessage(selfJid(ctx.bot), { text: `🔐 *Your new password* (${len} characters)\n\n${p}\n\n_Save it in a password manager, then delete this message._` });
      if (ctx.from !== selfJid(ctx.bot)) await ctx.reply("🔐 Sent to your own chat (Message yourself).");
    },
  },
  {
    name: "b64", aliases: ["base64"], category: "utility", desc: "Base64: .b64 encode hello | .b64 decode aGVsbG8=",
    run: async (ctx) => {
      const [mode, ...rest] = ctx.args; const t = rest.join(" ");
      if (!["encode", "decode"].includes((mode || "").toLowerCase()) || !t || t.length > 2000) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}b64 encode <text>  |  ${ctx.cfg.PREFIX}b64 decode <text>`);
      if (mode.toLowerCase() === "decode" && !/^[A-Za-z0-9+/_=-]+$/.test(t.replace(/\s+/g, ""))) return ctx.reply("❌ That is not valid base64.");
      try { await ctx.reply(mode.toLowerCase() === "encode" ? Buffer.from(t, "utf8").toString("base64") : Buffer.from(t, "base64").toString("utf8")); } catch (e) { await ctx.reply("❌ That is not valid base64."); }
    },
  },
  {
    name: "reverse", category: "fun", desc: "Reverse a text",
    run: async (ctx) => {
      const t = body(ctx);
      if (!t) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}reverse <text>`);
      // reverse by visible characters (graphemes) so Sinhala / Tamil letters keep their vowel signs
      const parts = typeof Intl.Segmenter === "function" ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(t)].map((s) => s.segment) : [...t];
      await ctx.reply(parts.reverse().join(""));
    },
  },
  {
    name: "todo", aliases: ["tasks"], category: "utility", desc: "To-do list: .todo add buy rice | .todo done 1",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      const list = (ctx.store.data.todos ||= []);
      const [sub, ...rest] = ctx.args; const P = ctx.cfg.PREFIX;
      const show = () => ctx.reply(list.length ? "✅ *To-do*\n\n" + list.map((t, i) => `${i + 1}. ${t.done ? "☑️ ~" + t.t + "~" : "⬜ " + t.t}`).join("\n") + `\n\n${P}todo add | done <n> | del <n> | clear` : `Your to-do list is empty.\nAdd: ${P}todo add buy rice`);
      const n = parseInt(rest[0], 10);
      switch ((sub || "").toLowerCase()) {
        case "add": { const t = rest.join(" ").trim(); if (!t) return show(); if (list.length >= 100) return ctx.reply("❌ Too many items."); list.push({ t: t.slice(0, 300), done: false }); ctx.store.save(); return show(); }
        case "done": if (!list[n - 1]) return show(); list[n - 1].done = !list[n - 1].done; ctx.store.save(); return show();
        case "del": if (!list[n - 1]) return show(); list.splice(n - 1, 1); ctx.store.save(); return show();
        case "clear": ctx.store.data.todos = []; ctx.store.save(); return ctx.reply("🗑️ To-do list cleared.");
        default: return show();
      }
    },
  },
  {
    name: "age", category: "utility", desc: "Age calculator: .age 2005-03-14",
    run: async (ctx) => {
      const b = parseDate(ctx.args[0] || "");
      if (!b) return ctx.reply(`🎂 Usage: ${ctx.cfg.PREFIX}age 2005-03-14   (or 14-03-2005)`);
      const t = parseDate(todayIn(ctx.cfg.TIMEZONE));
      let years = t.y - b.y, months = t.mo - b.mo, days = t.d - b.d;
      if (days < 0) { months--; days += new Date(Date.UTC(t.y, t.mo - 1, 0)).getUTCDate(); }
      if (months < 0) { years--; months += 12; }
      if (years < 0) return ctx.reply("❌ That date is in the future.");
      let next = Date.UTC(t.y, b.mo - 1, b.d); if (next < Date.UTC(t.y, t.mo - 1, t.d)) next = Date.UTC(t.y + 1, b.mo - 1, b.d);
      const left = Math.round((next - Date.UTC(t.y, t.mo - 1, t.d)) / 86400000);
      await ctx.reply(`🎂 *${years} years, ${months} months, ${days} days*\n📅 Total: ${Math.floor((Date.UTC(t.y, t.mo - 1, t.d) - Date.UTC(b.y, b.mo - 1, b.d)) / 86400000).toLocaleString()} days\n🎉 Next birthday in ${left === 0 ? "0 days - today! 🥳" : left + " days"}`);
    },
  },
  {
    name: "bmi", category: "utility", desc: "BMI: .bmi 65 170 (kg cm)",
    run: async (ctx) => {
      const kg = parseFloat(ctx.args[0]), cm = parseFloat(ctx.args[1]);
      if (!(kg > 10 && kg < 400 && cm > 80 && cm < 260)) return ctx.reply(`⚖️ Usage: ${ctx.cfg.PREFIX}bmi <weight kg> <height cm>   e.g. ${ctx.cfg.PREFIX}bmi 65 170`);
      const v = kg / ((cm / 100) ** 2);
      const cat = v < 18.5 ? "below the usual range" : v < 25 ? "in the usual range" : v < 30 ? "above the usual range" : "well above the usual range";
      await ctx.reply(`⚖️ BMI *${v.toFixed(1)}* - ${cat}\n_BMI is only a rough screening number. It says nothing about your health on its own - ask a doctor or nurse._`);
    },
  },
  {
    name: "convert", aliases: ["unit", "conv"], category: "utility", desc: "Units: .convert 10 km mi | .convert 5 perch m2",
    run: async (ctx) => {
      const [v, from, to] = ctx.args; const val = parseFloat(v);
      if (!(Number.isFinite(val) && from && to)) return ctx.reply(`📏 Usage: ${ctx.cfg.PREFIX}convert 10 km mi\n\nUnits: ${units}\n(perch / rood / acre are Sri Lankan land units)`);
      try { const r = convert(val, from, to); await ctx.reply(`📏 ${val} ${from} = *${Number(r.toPrecision(8))} ${to}*`); } catch (e) { await ctx.reply("❌ " + e.message); }
    },
  },
];
