// Games + a small virtual-coin economy (coins are only for fun, they have no value)
const quizData = require("../lib/quizdata");
const { numberOf } = require("../lib/utils");

const eco = (ctx) => (ctx.store.data.eco ||= {});
const wallet = (ctx, n) => (eco(ctx)[n] ||= { c: 0, d: 0, s: 0 });
const me = (ctx) => numberOf(ctx.sender);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const LETTERS = ["A", "B", "C", "D"];
const SYMBOLS = ["🍒", "🍋", "🔔", "⭐", "7️⃣"];

function bet(ctx, arg) {
  const w = wallet(ctx, me(ctx));
  const n = arg === "all" ? w.c : Math.floor(Number(arg));
  if (!Number.isFinite(n) || n < 10) { ctx.reply("❌ The minimum bet is 10 coins."); return null; }
  if (n > w.c) { ctx.reply(`❌ You only have ${w.c} coins.`); return null; }
  return { w, n };
}

module.exports = [
  {
    name: "quiz", aliases: ["trivia"], category: "games", desc: "Sri Lanka quiz (win 50 coins)",
    run: async (ctx) => {
      const cur = ctx.bot.quiz.get(ctx.from);
      if (cur && Date.now() - cur.at < 60000) return ctx.reply("⏳ A quiz is already running here. Answer it with " + ctx.cfg.PREFIX + "ans a");
      const [q, opts, ans] = pick(quizData);
      ctx.bot.quiz.set(ctx.from, { q, opts, ans, at: Date.now(), tried: new Set() });
      if (ctx.bot.quiz.size > 200) ctx.bot.quiz.delete(ctx.bot.quiz.keys().next().value);
      await ctx.reply(`🇱🇰 *Quiz time!*\n\n${q}\n\n${opts.map((o, i) => `${LETTERS[i]}) ${o}`).join("\n")}\n\nAnswer: *${ctx.cfg.PREFIX}ans a* (60 seconds, one try each)`);
    },
  },
  {
    name: "ans", aliases: ["answer"], category: "games", desc: "Answer the quiz: .ans b",
    run: async (ctx) => {
      const quiz = ctx.bot.quiz.get(ctx.from);
      if (!quiz) return ctx.reply(`No quiz is running. Start one with ${ctx.cfg.PREFIX}quiz`);
      if (Date.now() - quiz.at > 60000) { ctx.bot.quiz.delete(ctx.from); return ctx.reply(`⌛ Time is up! The answer was *${LETTERS[quiz.ans]}) ${quiz.opts[quiz.ans]}*`); }
      const i = LETTERS.indexOf((ctx.args[0] || "").toUpperCase());
      if (i < 0) return ctx.reply(`Answer with a letter: ${ctx.cfg.PREFIX}ans a`);
      const who = me(ctx);
      if (quiz.tried.has(who)) return ctx.reply("You already tried this one 😉");
      quiz.tried.add(who);
      if (i !== quiz.ans) return ctx.reply("❌ Not quite!");
      ctx.bot.quiz.delete(ctx.from);
      wallet(ctx, who).c += 50; ctx.store.save();
      await ctx.sock.sendMessage(ctx.from, { text: `✅ @${who} is right! *${LETTERS[quiz.ans]}) ${quiz.opts[quiz.ans]}*\n💰 +50 coins`, mentions: [who + "@s.whatsapp.net"] }, { quoted: ctx.msg });
    },
  },
  {
    name: "daily", category: "games", desc: "Free daily coins",
    run: async (ctx) => {
      const w = wallet(ctx, me(ctx)); const now = Date.now();
      if (now - w.d < 22 * 3600 * 1000) { const h = Math.ceil((22 * 3600 * 1000 - (now - w.d)) / 3600000); return ctx.reply(`⏳ Come back in about ${h} hour(s).`); }
      w.s = now - w.d < 48 * 3600 * 1000 ? Math.min(w.s + 1, 7) : 1;
      const gain = 100 + (w.s - 1) * 20; w.c += gain; w.d = now; ctx.store.save();
      await ctx.reply(`🎁 *Daily reward*: +${gain} coins${w.s > 1 ? ` (day ${w.s} streak 🔥)` : ""}\n💰 Balance: ${w.c}`);
    },
  },
  { name: "balance", aliases: ["bal", "wallet", "coins"], category: "games", desc: "Your coins", run: async (ctx) => ctx.reply(`💰 You have *${wallet(ctx, me(ctx)).c}* coins`) },
  {
    name: "top", aliases: ["leaderboard", "rich"], category: "games", desc: "Richest players",
    run: async (ctx) => {
      const rows = Object.entries(eco(ctx)).filter(([, w]) => w.c > 0).sort((a, b) => b[1].c - a[1].c).slice(0, 10);
      if (!rows.length) return ctx.reply(`Nobody has coins yet. Try ${ctx.cfg.PREFIX}daily`);
      const medals = ["🥇", "🥈", "🥉"];
      await ctx.sock.sendMessage(ctx.from, { text: "🏆 *Richest players*\n\n" + rows.map(([n, w], i) => `${medals[i] || i + 1 + "."} @${n}  —  ${w.c}`).join("\n"), mentions: rows.map(([n]) => n + "@s.whatsapp.net") }, { quoted: ctx.msg });
    },
  },
  {
    name: "give", aliases: ["pay"], category: "games", desc: "Give coins: .give @user 50",
    run: async (ctx) => {
      const t = ctx.targets[0]; const n = Math.floor(Number(ctx.args.find((a) => /^\d+$/.test(a))));
      if (!t || !(n > 0)) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}give @user 50`);
      const from = wallet(ctx, me(ctx)), to = numberOf(t);
      if (to === me(ctx)) return ctx.reply("😅 You can't give coins to yourself.");
      if (n > from.c) return ctx.reply(`❌ You only have ${from.c} coins.`);
      from.c -= n; wallet(ctx, to).c += n; ctx.store.save();
      await ctx.sock.sendMessage(ctx.from, { text: `✅ You gave ${n} coins to @${to}`, mentions: [t] }, { quoted: ctx.msg });
    },
  },
  {
    name: "slots", aliases: ["slot"], category: "games", desc: "Slot machine: .slots 50",
    run: async (ctx) => {
      const b = bet(ctx, (ctx.args[0] || "").toLowerCase()); if (!b) return;
      const r = [pick(SYMBOLS), pick(SYMBOLS), pick(SYMBOLS)];
      const same = new Set(r).size;
      const mult = same === 1 ? (r[0] === "7️⃣" ? 10 : 5) : same === 2 ? 1.5 : 0;
      const win = Math.floor(b.n * mult);
      b.w.c += win - b.n; ctx.store.save();
      await ctx.reply(`🎰 ${r.join(" | ")}\n\n${mult ? `🎉 You win *${win}* coins!` : `😢 You lost ${b.n} coins.`}\n💰 Balance: ${b.w.c}`);
    },
  },
  {
    name: "bet", aliases: ["cf"], category: "games", desc: "Coin flip bet: .bet 50 heads",
    run: async (ctx) => {
      const side = (ctx.args[1] || "").toLowerCase();
      if (!["heads", "tails", "h", "t"].includes(side)) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}bet 50 heads|tails`);
      const b = bet(ctx, (ctx.args[0] || "").toLowerCase()); if (!b) return;
      const flip = Math.random() < 0.5 ? "heads" : "tails";
      const won = flip[0] === side[0];
      b.w.c += won ? b.n : -b.n; ctx.store.save();
      await ctx.reply(`🪙 It's *${flip}*!\n${won ? `🎉 You win ${b.n} coins` : `😢 You lose ${b.n} coins`}\n💰 Balance: ${b.w.c}`);
    },
  },
  {
    name: "rps", aliases: ["rockpaper"], category: "games", desc: "Rock paper scissors: .rps rock",
    run: async (ctx) => {
      const names = { rock: "🪨", paper: "📄", scissors: "✂️" };
      const you = (ctx.args[0] || "").toLowerCase();
      if (!names[you]) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}rps rock|paper|scissors`);
      const bot = pick(Object.keys(names));
      const beats = { rock: "scissors", paper: "rock", scissors: "paper" };
      const res = you === bot ? "🤝 Draw!" : beats[you] === bot ? "🎉 You win! (+10 coins)" : "😜 I win!";
      if (beats[you] === bot) { wallet(ctx, me(ctx)).c += 10; ctx.store.save(); }
      await ctx.reply(`You ${names[you]}  vs  Bot ${names[bot]}\n\n${res}`);
    },
  },
];
