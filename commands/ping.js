const { tsOf } = require("../lib/utils");
module.exports = {
  name: "ping", aliases: ["speed"], category: "main", desc: "Check response speed",
  run: async ({ msg, reply }) => {
    const ms = Math.max(0, Date.now() - tsOf(msg.messageTimestamp) * 1000);
    await reply(`🏓 Pong! ${ms} ms`);
  },
};
