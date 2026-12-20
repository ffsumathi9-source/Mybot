const { formatUptime } = require("../lib/utils");
module.exports = {
  name: "alive", aliases: ["bot", "online"], category: "main", desc: "Check if the bot is running",
  run: async ({ sock, from, msg, reply, cfg, bot }) => {
    const text = `*${cfg.BOT_NAME}*\n\n${cfg.ALIVE_MSG}\n\n⏱️ Uptime: ${formatUptime((Date.now() - bot.startedAt) / 1000)}\n⚙️ Mode: ${cfg.MODE}\n\n${cfg.FOOTER}`;
    try {
      await sock.sendMessage(from, { image: { url: cfg.ALIVE_IMAGE_URL }, caption: text }, { quoted: msg });
    } catch (e) { await reply(text); }
  },
};
