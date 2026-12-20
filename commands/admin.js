const { numberOf } = require("../lib/utils");

const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const ownerOnly = (ctx) => (ctx.isOwner ? false : (ctx.reply("❌ Owner only command."), true));
const targetNumber = (ctx) => numberOf(ctx.targets[0] || "") || (ctx.args[0] || "").replace(/\D/g, "");

module.exports = [
  {
    name: "ban", category: "owner", desc: "Block a user from using your bot",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      const n = targetNumber(ctx);
      if (!n) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}ban @user | reply | number`);
      if (n === ctx.bot.number) return ctx.reply("❌ Can't ban yourself.");
      ctx.store.ban(n); await ctx.reply(`🚫 Banned ${n}`);
    },
  },
  {
    name: "unban", category: "owner", desc: "Unblock a user",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      const n = targetNumber(ctx);
      if (!n) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}unban @user | reply | number`);
      ctx.store.unban(n); await ctx.reply(`✅ Unbanned ${n}`);
    },
  },
  {
    name: "banlist", category: "owner", desc: "Show banned users",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      const b = ctx.store.data.banned;
      await ctx.reply(b.length ? "🚫 Banned:\n" + b.map((n) => "• " + n).join("\n") : "No banned users.");
    },
  },
  {
    name: "broadcast", aliases: ["bc"], category: "owner", desc: "Send a message to all your groups",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      const text = ctx.args.join(" ");
      if (!text) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}broadcast <message>`);
      const groups = Object.keys(await ctx.sock.groupFetchAllParticipating());
      if (groups.length > 30) return ctx.reply("❌ Too many groups for a safe broadcast (max 30).");
      await ctx.reply(`📡 Sending to ${groups.length} groups...`);
      let ok = 0;
      for (const g of groups) {
        try { await ctx.sock.sendMessage(g, { text: `📢 *${ctx.cfg.BOT_NAME}*\n\n${text}` }); ok++; } catch (e) {}
        await delay(3000); // go slow to avoid spam detection
      }
      await ctx.reply(`✅ Done: ${ok}/${groups.length}`);
    },
  },
  {
    name: "restart", category: "owner", desc: "Reconnect your bot",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      await ctx.reply("♻️ Reconnecting your bot...");
      setTimeout(() => require("../lib/manager").restartBot(ctx.bot.number).catch(console.error), 500);
    },
  },
  {
    name: "unlink", aliases: ["deletebot"], category: "owner", desc: "Remove your bot from this server",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      if ((ctx.args[0] || "").toLowerCase() !== "confirm")
        return ctx.reply(`⚠️ This logs the bot out of your WhatsApp and deletes everything stored for you on the server.\nTo continue send: *${ctx.cfg.PREFIX}unlink confirm*`);
      await ctx.reply("👋 Bot removed. Your session and settings were deleted from the server. Bye!");
      setTimeout(() => require("../lib/manager").removeBot(ctx.bot.number, { logout: true }).catch(console.error), 1500);
    },
  },
  {
    name: "repair", aliases: ["fixsession"], category: "owner", desc: "Fix \"Waiting for this message\" (resets chat encryption)",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      const all = (ctx.args[0] || "").toLowerCase() === "all";
      await ctx.reply(`🔧 Repairing ${all ? "ALL saved chat sessions" : "the sessions with your own phone"}...\nThe bot reconnects in a few seconds. Then send *${ctx.cfg.PREFIX}ping*.\n(You stay logged in - nothing is deleted except encryption sessions.)`);
      setTimeout(() => require("../lib/manager").restartBot(ctx.bot.number, { repair: true, all }).catch(console.error), 800);
    },
  },
];
