const TOGGLES = require("../lib/toggles");
const { formatUptime } = require("../lib/utils");

const MAIN_FIRST = ["menu", "alive", "ping", "debug", "owner"];
const ORDER = ["main", "download", "study", "lk", "utility", "games", "fun", "tools", "ai", "auto", "privacy", "group", "owner", "host"];
const TITLES = {
  main: "🏠 MAIN", download: "📥 DOWNLOAD", study: "📚 STUDY", lk: "🇱🇰 SRI LANKA", utility: "🧰 UTILITY", games: "🎮 GAMES & COINS",
  fun: "🎲 FUN", tools: "🛠️ TOOLS", ai: "🤖 AI", auto: "⚡ AUTO FEATURES", privacy: "🕶️ PRIVACY & GHOST", group: "👥 GROUP", owner: "👑 OWNER", host: "🖥️ HOST",
};
const INFO = {
  main: "Check the bot", download: "Songs with cover pictures, TikTok, Facebook, Instagram, X", study: "Past papers for students",
  lk: "Poya days, rates, time abroad, news, emergency numbers", utility: "Calculator, weather, reminders, notes, polls, converters",
  games: "Quiz, daily coins, slots and more", fun: "Dice, quotes, fancy fonts", tools: "Stickers, save statuses & view-once",
  ai: "Ask AI, translate, summarize", auto: "Things the bot does by itself (ON/OFF)", privacy: "Hide last seen / blue ticks, disappearing chats",
  group: "Admin tools, filters, welcome, warnings", owner: "Your bot's settings", host: "Server owner only",
};
const ALIAS = { dl: "download", downloads: "download", paper: "study", papers: "study", sl: "lk", lanka: "lk", srilanka: "lk", util: "utility", utilities: "utility", game: "games", eco: "games", economy: "games", tool: "tools", admin: "group", groups: "group", automation: "auto", ghost: "privacy", hidden: "privacy", secret: "privacy" };

function greeting(tz) {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: tz }).format(new Date())) % 24;
  return h < 12 ? "Good morning 🌅 · සුභ උදෑසනක්" : h < 17 ? "Good afternoon ☀️ · සුභ දහවලක්" : h < 21 ? "Good evening 🌇 · සුභ සන්ධ්‍යාවක්" : "Good night 🌙 · සුභ රාත්‍රියක්";
}

module.exports = {
  name: "menu", aliases: ["help", "list"], category: "main", desc: "Show the menu (.menu games | .menu 3 | .menu all)",
  run: async ({ sock, from, msg, commands, reply, cfg, bot, args }) => {
    const P = cfg.PREFIX;
    const isHost = !!process.env.HOST_NUMBER && bot.number === process.env.HOST_NUMBER.replace(/\D/g, "");
    const groups = {};
    for (const c of new Set(commands.values())) {
      const cat = c.category || "other";
      if (cat === "host" && !isHost) continue;
      (groups[cat] ||= []).push(c);
    }
    if (groups.main) groups.main.sort((a, b) => MAIN_FIRST.indexOf(a.name) - MAIN_FIRST.indexOf(b.name));
    const cats = ORDER.filter((k) => groups[k]);
    const total = cats.reduce((n, k) => n + groups[k].length, 0);

    const page = (k) => {
      const list = groups[k];
      let t = `┏━━━「 ${TITLES[k]} 」\n┃ _${INFO[k] || ""}_\n┃ ${list.length} command${list.length > 1 ? "s" : ""}\n┗━━━━━━━━━━━━━━━━\n\n`;
      for (const c of list) t += `▸ *${P}${c.name}*\n   ${c.desc}\n`;
      return t + `\n◀ Back: *${P}menu*   ·   All: *${P}menu all*\n\n${cfg.FOOTER}`;
    };

    // ".menu 3" / ".menu games" -> one category page
    const want = (args[0] || "").toLowerCase();
    if (want && want !== "all") {
      const byNum = /^\d+$/.test(want) ? cats[Number(want) - 1] : null;
      const key = byNum || (cats.includes(want) ? want : ALIAS[want]);
      if (key && groups[key]) return reply(page(key));
      return reply(`❌ No such category.\nTry *${P}menu* to see the list.`);
    }
    // ".menu all" -> everything
    if (want === "all") {
      let list = "";
      for (const k of cats) list += page(k).split("\n").slice(0, -4).join("\n") + "\n\n";
      return reply(`📜 *ALL COMMANDS* (${total})\n\n${list}${cfg.FOOTER}`);
    }

    // default: picture + info, then a tidy category list
    let time = "";
    try { time = new Date().toLocaleTimeString("en-US", { timeZone: cfg.TIMEZONE, hour: "2-digit", minute: "2-digit" }); } catch (e) {}
    const on = TOGGLES.filter((x) => cfg[x.key]).map((x) => `${x.icon} ${x.label}`);
    let head = `╭━━━━━━━━━━━━━━━━━━━╮\n┃  ✨ *${cfg.BOT_NAME}* ✨\n╰━━━━━━━━━━━━━━━━━━━╯\n👋 ${greeting(cfg.TIMEZONE)}\n\n`;
    head += `┏━「 🤖 *BOT INFO* 」\n┃ 👤 Owner     : +${bot.number}\n┃ ⚙️ Mode      : ${cfg.MODE}\n┃ 🔰 Prefix    : ${cfg.PREFIX}\n┃ ⏱️ Uptime    : ${formatUptime((Date.now() - bot.startedAt) / 1000)}\n┃ 🕒 Time      : ${time}\n┃ 📦 Commands  : ${total}\n┗━━━━━━━━━━━━━━━━\n\n`;
    head += `⚡ *Active:* ${on.length ? on.join(" · ") : "nothing yet"}\n_Change with_ *${P}settings*`;

    let idx = `┏━「 📂 *CATEGORIES* 」\n`;
    cats.forEach((k, i) => { idx += `┃ ${String(i + 1).padStart(2, " ")} ‧ ${TITLES[k]}  _(${groups[k].length})_\n`; });
    idx += `┗━━━━━━━━━━━━━━━━\n\n👉 Open one:  *${P}menu 5*  or  *${P}menu games*\n📜 Everything:  *${P}menu all*\n\n⭐ *Popular:*  ${P}song · ${P}ytsearch · ${P}dl · ${P}vision · ${P}sticker · ${P}tiktok · ${P}quiz · ${P}poya · ${P}rate · ${P}weather\n\n${cfg.FOOTER}`;

    try { await sock.sendMessage(from, { image: { url: cfg.MENU_IMAGE_URL }, caption: head }, { quoted: msg }); } catch (e) { await reply(head); }
    await sock.sendMessage(from, { text: idx }, { quoted: msg });
  },
};
