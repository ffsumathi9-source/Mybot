const { calc } = require("../lib/calc");
const ai = require("../lib/ai");

const WMO = (c) =>
  c === 0 ? "☀️ Clear" : c <= 3 ? "⛅ Partly cloudy" : c <= 48 ? "🌫️ Fog" : c <= 57 ? "🌦️ Drizzle" : c <= 67 ? "🌧️ Rain" :
  c <= 77 ? "❄️ Snow" : c <= 82 ? "🌧️ Showers" : c <= 86 ? "🌨️ Snow showers" : "⛈️ Thunderstorm";

const getJson = async (url) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r.json();
};

module.exports = [
  {
    name: "calc", aliases: ["calculate", "math"], category: "utility", desc: "Calculator: .calc (5+3)*2/4",
    run: async (ctx) => {
      const q = ctx.args.join(" ");
      if (!q) return ctx.reply(`🧮 Usage: ${ctx.cfg.PREFIX}calc 12*(3+4)\nSupports + - * / % ^ ( ) sqrt abs round floor ceil sin cos tan log ln exp pi e`);
      try { await ctx.reply(`🧮 ${q.trim()}\n= *${calc(q)}*`); } catch (e) { await ctx.reply("❌ I could not calculate that: " + e.message); }
    },
  },
  {
    name: "weather", aliases: ["w"], category: "utility", desc: "Weather: .weather Colombo",
    run: async (ctx) => {
      const q = ctx.args.join(" ").trim();
      if (!q) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}weather <city>`);
      try {
        const g = await getJson("https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&name=" + encodeURIComponent(q));
        const p = g.results?.[0];
        if (!p) return ctx.reply("❌ City not found.");
        const w = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${p.latitude}&longitude=${p.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&timezone=auto`);
        const c = w.current;
        await ctx.reply(`🌍 *${p.name}${p.country ? ", " + p.country : ""}*\n\n${WMO(c.weather_code)}\n🌡️ ${c.temperature_2m}°C (feels ${c.apparent_temperature}°C)\n💧 Humidity ${c.relative_humidity_2m}%\n💨 Wind ${c.wind_speed_10m} km/h`);
      } catch (e) { await ctx.reply("❌ Could not get the weather right now."); }
    },
  },
  {
    name: "qr", aliases: ["qrcode"], category: "utility", desc: "Make a QR code: .qr any text or link",
    run: async (ctx) => {
      const t = ctx.args.join(" ").trim();
      if (!t) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}qr <text or link>`);
      if (t.length > 800) return ctx.reply("❌ Too long for a QR code.");
      let QR;
      try { QR = require("qrcode"); } catch (e) { return ctx.reply("❌ QR codes are not installed on this server."); }
      const buf = await QR.toBuffer(t, { width: 512, margin: 2 });
      await ctx.sock.sendMessage(ctx.from, { image: buf, caption: `🔳 ${t.slice(0, 100)}` }, { quoted: ctx.msg });
    },
  },
  {
    name: "tr", aliases: ["translate"], category: "utility", desc: "Translate: .tr sinhala good morning",
    run: async (ctx) => {
      const [lang, ...rest] = ctx.args;
      const text = rest.join(" ").trim() || ctx.quoted?.message?.conversation || ctx.quoted?.message?.extendedTextMessage?.text || "";
      if (!lang || !text) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}tr <language> <text>\n(or reply to a message: ${ctx.cfg.PREFIX}tr english)`);
      const r = await ai.ask(ctx.bot, { system: "You are a translator. Translate the user's text into the requested language. Output ONLY the translation, nothing else.", prompt: `Language: ${lang}\n\nText:\n${text}`, maxTokens: 600 });
      await ctx.reply(r.error || `🌐 *${lang}*\n\n${r.text}`);
    },
  },
];
