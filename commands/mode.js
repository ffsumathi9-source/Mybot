module.exports = [
  {
    name: "mode", category: "owner", desc: "Switch public / private mode",
    run: async ({ args, reply, isOwner, cfg, store }) => {
      if (!isOwner) return reply("❌ Owner only command.");
      const m = (args[0] || "").toLowerCase();
      if (!["public", "private"].includes(m))
        return reply(`Current mode: *${cfg.MODE}*\nprivate = only you can use the bot\npublic = everyone can use it\n\nUsage: ${cfg.PREFIX}mode public | private`);
      cfg.MODE = m; store.setFlag("MODE", m);
      await reply(`✅ Mode changed to *${m}*`);
    },
  },
  {
    name: "prefix", category: "owner", desc: "Change the command prefix",
    run: async ({ args, reply, isOwner, cfg, store }) => {
      if (!isOwner) return reply("❌ Owner only command.");
      const p = args[0];
      if (!p || p.length > 2) return reply(`Current prefix: *${cfg.PREFIX}*\nUsage: ${cfg.PREFIX}prefix !`);
      cfg.PREFIX = p; store.setFlag("PREFIX", p);
      await reply(`✅ Prefix changed to *${p}*`);
    },
  },
];
