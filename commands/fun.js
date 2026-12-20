const BALL = ["It is certain 🎱", "Without a doubt ✅", "Yes ✅", "Most likely 👍", "Ask again later 🤔", "Cannot predict now 🌫️", "Don't count on it ❌", "My answer is no ❌", "Very doubtful 😬"];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

module.exports = [
  {
    name: "dice", aliases: ["roll"], category: "fun", desc: "Roll a dice: .dice or .dice 20",
    run: async ({ args, reply }) => {
      const n = Math.min(1000, Math.max(2, parseInt(args[0], 10) || 6));
      await reply(`🎲 d${n}: *${1 + Math.floor(Math.random() * n)}*`);
    },
  },
  { name: "flip", aliases: ["coin"], category: "fun", desc: "Flip a coin", run: async ({ reply }) => reply(`🪙 *${Math.random() < 0.5 ? "Heads" : "Tails"}*`) },
  {
    name: "choose", aliases: ["pick"], category: "fun", desc: "Choose for me: .choose tea | coffee | juice",
    run: async ({ args, reply, cfg }) => {
      const opts = args.join(" ").split(/[|,]/).map((s) => s.trim()).filter(Boolean);
      if (opts.length < 2) return reply(`Usage: ${cfg.PREFIX}choose tea | coffee | juice`);
      await reply(`🤔 I choose: *${pick(opts)}*`);
    },
  },
  {
    name: "8ball", aliases: ["ball"], category: "fun", desc: "Ask the magic 8-ball",
    run: async ({ args, reply, cfg }) => (args.length ? reply(`🎱 ${pick(BALL)}`) : reply(`Usage: ${cfg.PREFIX}8ball <question>`)),
  },
];
