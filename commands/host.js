// Commands for the person who runs the server (set HOST_NUMBER to your own number).
const stats = require("../lib/stats");
const { formatUptime } = require("../lib/utils");

const isHost = (ctx) => ctx.isOwner && !!process.env.HOST_NUMBER && ctx.bot.number === process.env.HOST_NUMBER.replace(/\D/g, "");

module.exports = [
  {
    name: "hostinfo", category: "host", desc: "Server statistics (host only)",
    run: async (ctx) => {
      if (!isHost(ctx)) return;
      const s = require("../lib/manager").summary();
      const mem = Math.round(process.memoryUsage().rss / 1048576);
      await ctx.reply(`🖥️ *Host info*\n\n🟢 Online: ${s.online}\n👥 Linked: ${s.total}/${s.max}\n⌨️ Commands served: ${stats.data.commands}\n⏱️ Uptime: ${formatUptime(process.uptime())}\n💾 Memory: ${mem} MB`);
    },
  },
  {
    name: "removebot", category: "host", desc: "Remove a user's bot (host only)",
    run: async (ctx) => {
      if (!isHost(ctx)) return;
      const n = (ctx.args[0] || "").replace(/\D/g, "");
      if (!n) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}removebot <number>`);
      const manager = require("../lib/manager");
      if (!manager.bots.has(n)) return ctx.reply("No bot found for that number.");
      await manager.removeBot(n, { logout: true });
      await ctx.reply(`✅ Removed bot ${n}`);
    },
  },
  {
    name: "hostbroadcast", aliases: ["hostbc"], category: "host", desc: "Announcement to EVERY user's own chat (host)",
    run: async (ctx) => {
      if (!isHost(ctx)) return;
      const text = ctx.text.replace(/^\S+\s*/, "").trim();
      if (!text) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}hostbroadcast <message>`);
      const { selfJid } = require("../lib/self");
      const manager = require("../lib/manager");
      let ok = 0;
      for (const b of manager.bots.values()) {
        if (b.status !== "online") continue;
        try { await b.sock.sendMessage(selfJid(b), { text: `📢 *Announcement from the host*\n\n${text}` }); ok++; } catch (e) {}
        await new Promise((r) => setTimeout(r, 2000));
      }
      await ctx.reply(`✅ Sent to ${ok} user(s).`);
    },
  },
];
