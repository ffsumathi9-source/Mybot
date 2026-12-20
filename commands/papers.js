const papers = require("../lib/papers");
const { runHeavy } = require("../lib/heavy");
const manager = () => require("../lib/manager");

const isHost = (ctx) => ctx.isOwner && !!process.env.HOST_NUMBER && ctx.bot.number === process.env.HOST_NUMBER.replace(/\D/g, "");
const safeName = (s) => s.replace(/[^\p{L}\p{N} _.-]/gu, "").trim() || "paper";
const COOLDOWN = 15000;
const lastUse = new Map();
let active = 0;

async function sendPaper(ctx, p) {
  if (require("../lib/watchdog").underPressure()) return ctx.reply("⏳ The server is low on memory right now. Please try again in a minute.");
  const who = ctx.sender;
  if (!ctx.isOwner && Date.now() - (lastUse.get(who) || 0) < COOLDOWN) return ctx.reply("⏳ Please wait a few seconds before the next paper.");
  if (active >= 2) return ctx.reply("⏳ Busy with other downloads. Try again in a minute.");
  active++; lastUse.set(who, Date.now());
  try {
    await ctx.reply(`⏳ Sending *${papers.label(p)}* ...`);
    const buffer = await runHeavy(() => papers.fetchPdf(p.url));
    await ctx.sock.sendMessage(ctx.from, { document: buffer, mimetype: "application/pdf", fileName: safeName(papers.label(p).replace(/ · /g, " ")) + ".pdf", caption: `📚 ${papers.label(p)}\n\n${ctx.cfg.FOOTER}` }, { quoted: ctx.msg });
  } catch (e) {
    await ctx.reply("❌ Could not get that paper: " + e.message);
  } finally { active--; }
}

function summary() {
  const all = papers.all();
  if (!all.length) return "No papers have been added yet.";
  const uniq = (k) => [...new Set(all.map((p) => p[k]).filter(Boolean))].sort();
  const years = uniq("year");
  return `📦 ${all.length} papers\n🎓 Levels: ${uniq("grade").join(", ")}\n📘 Subjects: ${uniq("subject").slice(0, 25).join(", ")}\n📅 Years: ${years[0]}${years.length > 1 ? " - " + years[years.length - 1] : ""}`;
}

module.exports = [
  {
    name: "paper", aliases: ["pastpaper", "pp"], category: "study", desc: "Past papers: .paper al physics 2023", timeoutSec: 180,
    run: async (ctx) => {
      const q = ctx.args.join(" ").trim();
      const P = ctx.cfg.PREFIX;
      if (!q) return ctx.reply(`📚 *Past papers*\n\n${summary()}\n\nUsage:\n• ${P}paper <level> <subject> <year> <medium>\n  e.g. *${P}paper al physics 2023 sinhala*\n• ${P}paper ol maths\n• pick from a list with *${P}paper 2*`);

      // pick a number from the last list
      if (/^\d{1,3}$/.test(q) && ctx.bot.lastPaper.has(ctx.sender)) {
        const p = ctx.bot.lastPaper.get(ctx.sender)[Number(q) - 1];
        return p ? sendPaper(ctx, p) : ctx.reply("❌ No such number in the last list.");
      }
      const found = papers.search(q);
      if (!found.length) return ctx.reply(`❌ Nothing found for *${q}*.\n\n${summary()}`);
      if (found.length === 1) return sendPaper(ctx, found[0]);
      const shown = found.slice(0, 15);
      ctx.bot.lastPaper.set(ctx.sender, shown);
      if (ctx.bot.lastPaper.size > 200) ctx.bot.lastPaper.delete(ctx.bot.lastPaper.keys().next().value);
      await ctx.reply(`📚 *${found.length} papers found*${found.length > 15 ? " (first 15)" : ""}\n\n${shown.map((p, i) => `${i + 1}. ${papers.label(p)}`).join("\n")}\n\nSend *${P}paper <number>* to get one.`);
    },
  },
  {
    name: "addpaper", category: "host", desc: "Add papers (host): level | subject | year | medium | link",
    run: async (ctx) => {
      if (!isHost(ctx)) return;
      const lines = ctx.text.split("\n");
      lines[0] = lines[0].replace(/^\S+\s*/, ""); // drop ".addpaper"
      const rows = lines.map((l) => l.trim()).filter(Boolean);
      const parsed = rows.map(papers.parseLine).filter(Boolean);
      if (!parsed.length)
        return ctx.reply(`Format (one paper per line):\n\n${ctx.cfg.PREFIX}addpaper al | physics | 2023 | sinhala | https://example.com/file.pdf\nal | chemistry | 2023 | sinhala | marking | https://example.com/ms.pdf\n\nlevel | subject | year | medium | [type] | direct link`);
      papers.add(parsed);
      await ctx.reply(`✅ Added ${parsed.length} paper(s). Library now has ${papers.all().length}.`);
    },
  },
  {
    name: "delpaper", category: "host", desc: "Delete a paper by its number (host)",
    run: async (ctx) => {
      if (!isHost(ctx)) return;
      const n = Number(ctx.args[0]);
      if (!n) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}delpaper <number from ${ctx.cfg.PREFIX}paperlist>`);
      const x = papers.remove(n);
      await ctx.reply(x ? `🗑️ Removed ${papers.label(x)}` : "❌ No such number.");
    },
  },
  {
    name: "paperlist", category: "host", desc: "List every paper with its number (host)",
    run: async (ctx) => {
      if (!isHost(ctx)) return;
      const all = papers.all();
      await ctx.reply(all.length ? all.slice(0, 80).map((p, i) => `${i + 1}. ${papers.label(p)}`).join("\n") + (all.length > 80 ? `\n… +${all.length - 80} more` : "") : "Library is empty.");
    },
  },
];
