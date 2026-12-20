const getJson = async (url) => { const r = await fetch(url, { signal: AbortSignal.timeout(10000), headers: { "user-agent": "DINETH-MD-Mini-Bot/6 (WhatsApp bot)" } }); if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); };

module.exports = [
  {
    name: "wiki", aliases: ["wikipedia"], category: "utility", desc: "Wikipedia: .wiki Sigiriya | .wiki si ශ්‍රී ලංකාව",
    run: async (ctx) => {
      let [lang, ...rest] = ctx.args;
      if (!["si", "en", "ta"].includes((lang || "").toLowerCase())) { rest = ctx.args; lang = "en"; }
      const q = rest.join(" ").trim();
      if (!q) return ctx.reply(`📚 Usage: ${ctx.cfg.PREFIX}wiki <topic>   or   ${ctx.cfg.PREFIX}wiki si <topic>  (Sinhala)  /  ta (Tamil)`);
      lang = lang.toLowerCase();
      try {
        const found = await getJson(`https://${lang}.wikipedia.org/w/rest.php/v1/search/title?limit=1&q=${encodeURIComponent(q)}`);
        const page = found.pages?.[0];
        if (!page) return ctx.reply("❌ Nothing found.");
        const s = await getJson(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(page.key)}`);
        const text = (s.extract || "").slice(0, 700);
        await ctx.reply(`📚 *${s.title}*\n\n${text}${(s.extract || "").length > 700 ? "…" : ""}\n\n🔗 ${s.content_urls?.desktop?.page || ""}`);
      } catch (e) { await ctx.reply("❌ Could not reach Wikipedia right now."); }
    },
  },
  {
    name: "define", aliases: ["meaning", "dict"], category: "utility", desc: "English dictionary: .define serene",
    run: async (ctx) => {
      const w = ctx.args[0];
      if (!w) return ctx.reply(`📖 Usage: ${ctx.cfg.PREFIX}define <english word>`);
      try {
        const j = await getJson("https://api.dictionaryapi.dev/api/v2/entries/en/" + encodeURIComponent(w.toLowerCase()));
        const e = j[0];
        const lines = (e.meanings || []).slice(0, 3).map((m) => `• _${m.partOfSpeech}_: ${m.definitions[0].definition}${m.definitions[0].example ? `\n   e.g. "${m.definitions[0].example}"` : ""}`);
        await ctx.reply(`📖 *${e.word}*${e.phonetic ? `  ${e.phonetic}` : ""}\n\n${lines.join("\n")}`);
      } catch (e) { await ctx.reply("❌ I could not find that word."); }
    },
  },
];
