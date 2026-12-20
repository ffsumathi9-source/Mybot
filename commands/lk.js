// Sri Lanka specials
const { nextFullMoons } = require("../lib/moon");
const { parseRss } = require("../lib/rss");

const getJson = async (url) => { const r = await fetch(url, { signal: AbortSignal.timeout(10000) }); if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); };

const CITY = {
  colombo: "Asia/Colombo", "sri lanka": "Asia/Colombo", london: "Europe/London", dubai: "Asia/Dubai", doha: "Asia/Qatar", qatar: "Asia/Qatar",
  riyadh: "Asia/Riyadh", kuwait: "Asia/Kuwait", muscat: "Asia/Muscat", bahrain: "Asia/Bahrain", singapore: "Asia/Singapore", tokyo: "Asia/Tokyo",
  japan: "Asia/Tokyo", seoul: "Asia/Seoul", korea: "Asia/Seoul", sydney: "Australia/Sydney", melbourne: "Australia/Melbourne", auckland: "Pacific/Auckland",
  "new york": "America/New_York", toronto: "America/Toronto", "los angeles": "America/Los_Angeles", paris: "Europe/Paris", berlin: "Europe/Berlin",
  rome: "Europe/Rome", italy: "Europe/Rome", mumbai: "Asia/Kolkata", delhi: "Asia/Kolkata", india: "Asia/Kolkata", "kuala lumpur": "Asia/Kuala_Lumpur",
  malaysia: "Asia/Kuala_Lumpur", "hong kong": "Asia/Hong_Kong", moscow: "Europe/Moscow", istanbul: "Europe/Istanbul", cairo: "Africa/Cairo", male: "Indian/Maldives", maldives: "Indian/Maldives",
};
const clock = (tz, now = new Date()) => now.toLocaleString("en-GB", { timeZone: tz, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
const isZone = (z) => { try { new Intl.DateTimeFormat("en", { timeZone: z }); return true; } catch (e) { return false; } };

const rateCache = new Map(); // base -> {at, rates}
async function rates(base) {
  const c = rateCache.get(base);
  if (c && Date.now() - c.at < 30 * 60000) return c.rates;
  const j = await getJson("https://open.er-api.com/v6/latest/" + base);
  if (j.result !== "success" || !j.rates) throw new Error("bad answer");
  rateCache.set(base, { at: Date.now(), rates: j.rates });
  return j.rates;
}

const NUMBERS = [
  ["🚓 Police emergency", "119"], ["🚑 Ambulance (Suwa Seriya)", "1990"], ["🚒 Fire & Rescue", "110"], ["🌊 Disaster Management Centre", "117"],
  ["ℹ️ Government information", "1919"], ["💚 Mental health helpline", "1926"], ["🧒 Child & women helpline", "1929"], ["⚡ CEB electricity breakdown", "1987"], ["🚰 Water board", "1939"],
];

module.exports = [
  {
    name: "poya", aliases: ["fullmoon"], category: "lk", desc: "Next Poya (full moon) days",
    run: async (ctx) => {
      const tz = "Asia/Colombo";
      const list = nextFullMoons(new Date(), 3).map((d) => {
        const day = d.toLocaleDateString("en-GB", { timeZone: tz, weekday: "long", day: "numeric", month: "long", year: "numeric" });
        const time = d.toLocaleTimeString("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false });
        return `🌕 *${day}*\n    full moon at ${time}`;
      });
      await ctx.reply(`🇱🇰 *Next Poya days*\n\n${list.join("\n\n")}\n\n_Calculated from the moon (Sri Lanka time). The official calendar decides the exact Poya day - it can differ by a day._`);
    },
  },
  {
    name: "rate", aliases: ["exchange", "currency", "lkr"], category: "lk", desc: "Exchange rates: .rate 100 usd | .rate 5000 lkr usd",
    run: async (ctx) => {
      const a = ctx.args.map((x) => x.toLowerCase());
      const amount = /^[\d.,]+$/.test(a[0] || "") ? parseFloat(a.shift().replace(/,/g, "")) : 1;
      const from = (a[0] || "usd").toUpperCase();
      const to = (a[1] || (from === "LKR" ? "USD" : "LKR")).toUpperCase();
      if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to) || !(amount > 0)) return ctx.reply(`💱 Usage:\n• ${ctx.cfg.PREFIX}rate usd  (to rupees)\n• ${ctx.cfg.PREFIX}rate 100 usd\n• ${ctx.cfg.PREFIX}rate 5000 lkr usd`);
      try {
        const r = (await rates(from))[to];
        if (!r) return ctx.reply("❌ I don't know that currency.");
        const f = (n) => n.toLocaleString("en-US", { maximumFractionDigits: n < 1 ? 6 : 2 });
        await ctx.reply(`💱 *${f(amount)} ${from}* = *${f(amount * r)} ${to}*\n_1 ${from} = ${f(r)} ${to} (market rate - banks differ)_`);
      } catch (e) { await ctx.reply("❌ Could not get the exchange rate right now."); }
    },
  },
  {
    name: "time", aliases: ["clock", "worldtime"], category: "lk", desc: "Time in Sri Lanka and abroad: .time dubai",
    run: async (ctx) => {
      const q = ctx.args.join(" ").toLowerCase().trim();
      if (!q) {
        const rows = ["colombo", "dubai", "doha", "london", "rome", "tokyo", "sydney", "new york"].map((c) => `🕒 ${c.replace(/\b\w/g, (x) => x.toUpperCase()).padEnd(10)} ${clock(CITY[c])}`);
        return ctx.reply(`🌍 *World clock*\n\n${rows.join("\n")}\n\nAnother place: ${ctx.cfg.PREFIX}time <city>`);
      }
      const tz = CITY[q] || (isZone(ctx.args.join(" ").trim()) ? ctx.args.join(" ").trim() : null);
      if (!tz) return ctx.reply("❌ I don't know that city. Try a big city name (dubai, london, tokyo ...) or a zone like Asia/Dubai.");
      await ctx.reply(`🕒 *${q.replace(/\b\w/g, (x) => x.toUpperCase())}*: ${clock(tz)}\n🇱🇰 Sri Lanka: ${clock("Asia/Colombo")}`);
    },
  },
  {
    name: "sos", aliases: ["emergency", "numbers"], category: "lk", desc: "Important phone numbers in Sri Lanka",
    run: async (ctx) => ctx.reply(`🇱🇰 *Useful numbers*\n\n${NUMBERS.map(([n, v]) => `${n}: *${v}*`).join("\n")}\n\n_Check numbers before relying on them - they can change._`),
  },
  {
    name: "news", aliases: ["headlines"], category: "lk", desc: "Latest headlines (set NEWS_FEEDS to your favourite RSS)",
    run: async (ctx) => {
      const feeds = (process.env.NEWS_FEEDS || "https://feeds.bbci.co.uk/sinhala/rss.xml").split(",").map((s) => s.trim()).filter(Boolean);
      try {
        const r = await fetch(feeds[0], { signal: AbortSignal.timeout(10000) });
        if (!r.ok) throw new Error("HTTP " + r.status);
        const items = parseRss(await r.text(), 7);
        if (!items.length) throw new Error("empty");
        await ctx.reply(`📰 *Headlines*\n\n${items.map((i, n) => `${n + 1}. ${i.title}${i.link ? `\n${i.link}` : ""}`).join("\n\n")}`);
      } catch (e) { await ctx.reply("❌ Could not load the news right now."); }
    },
  },
];
